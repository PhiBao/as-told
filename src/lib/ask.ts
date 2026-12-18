import { createAdminClient } from "./amplify-admin";
import { choosePassage } from "./gate";
import { HttpError } from "./http";
import { embedText, toVectorLiteral } from "./nebius";
import { normalizeQuestion } from "./normalization";
import { presignGet } from "./aws/s3";
import { buildGateCandidates, gateTextFor, matchPassages, type PassageCandidate } from "./retrieval";

export type AskResult =
  | {
      outcome: "answered";
      matchType: "recording" | "gap_exact" | "gap_answer";
      passageId: string;
      quote: string | null;
      promptQuestion: string | null;
      startMs: number;
      endMs: number;
      audioUrl: string;
      gap?: { id: string; questionText: string };
    }
  | {
      outcome: "abstained";
      gap: { id: string; questionText: string; createdAt: string; status: "open" };
    };

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export function validateQuestion(question: string): string {
  const collapsed = question.trim().replace(/\s+/g, " ");
  if (collapsed.length < 2 || collapsed.length > 300 || CONTROL_CHARS.test(question)) {
    throw new HttpError(400, "invalid_question", "Ask a short cooking question (2–300 characters).");
  }
  return collapsed;
}

async function logAskEvent(
  admin: ReturnType<typeof createAdminClient>,
  row: {
    recipeId: string;
    questionText: string;
    outcome: "answered" | "abstained";
    matchType: string | null;
    passageId: string | null;
    topSimilarity: number | null;
    latencyMs: number;
  },
): Promise<void> {
  const { error } = await admin.from("ask_events").insert({
    recipe_id: row.recipeId,
    question_text: row.questionText,
    outcome: row.outcome,
    match_type: row.matchType,
    passage_id: row.passageId,
    top_similarity: row.topSimilarity,
    latency_ms: row.latencyMs,
  });
  if (error) {
    console.error(JSON.stringify({ scope: "ask.log", code: error.code ?? "log_failed", recipeId: row.recipeId }));
  }
}

async function answeredResult(
  recipeAudioKey: string | null,
  candidate: PassageCandidate,
  matchType: "recording" | "gap_exact" | "gap_answer",
  gap?: { id: string; questionText: string },
): Promise<AskResult> {
  const audioKey = candidate.audioKey ?? recipeAudioKey;
  if (!audioKey) throw new HttpError(503, "embedding_unavailable", "That clip isn't available right now. Try again.");
  const audioUrl = await presignGet(audioKey, 3600);
  return {
    outcome: "answered",
    matchType,
    passageId: candidate.id,
    quote: candidate.quoteText,
    promptQuestion: candidate.promptQuestion,
    startMs: candidate.startMs,
    endMs: candidate.endMs,
    audioUrl,
    ...(gap ? { gap } : {}),
  };
}

export async function askQuestion(input: {
  slug: string;
  question: string;
  userId: string | null;
}): Promise<AskResult> {
  const startedAt = Date.now();
  const questionText = validateQuestion(input.question);
  const normalized = normalizeQuestion(questionText);
  const admin = createAdminClient();

  const { data: recipe } = await admin.from("recipes").select("*").eq("slug", input.slug).maybeSingle();
  if (!recipe || (!recipe.is_demo && recipe.owner_id !== input.userId)) {
    throw new HttpError(404, "not_found", "We couldn't find that recipe.");
  }
  if (recipe.status !== "ready") {
    throw new HttpError(409, "not_ready", "This recipe isn't ready to answer questions yet.");
  }

  // Deterministic exact-gap match first: a question the cook already
  // answered by voice returns her clip immediately, model-free.
  const { data: answeredGap } = await admin
    .from("gap_questions")
    .select("*")
    .eq("recipe_id", recipe.id)
    .eq("normalized_text", normalized)
    .eq("status", "answered")
    .not("answer_passage_id", "is", null)
    .maybeSingle();
  if (answeredGap?.answer_passage_id) {
    const { data: passage } = await admin
      .from("passages")
      .select("*")
      .eq("id", answeredGap.answer_passage_id)
      .maybeSingle();
    if (passage) {
      const candidate: PassageCandidate = {
        id: passage.id,
        kind: passage.kind,
        quoteText: passage.quote_text,
        promptQuestion: passage.prompt_question,
        startMs: passage.start_ms,
        endMs: passage.end_ms,
        audioKey: passage.audio_key,
        stepIndex: passage.step_index,
        chunkIndex: passage.chunk_index,
        gapQuestionId: passage.gap_question_id,
        transcriptStatus: passage.transcript_status,
        similarity: null,
      };
      const result = await answeredResult(recipe.audio_key, candidate, "gap_exact", {
        id: answeredGap.id,
        questionText: answeredGap.question_text,
      });
      await logAskEvent(admin, {
        recipeId: recipe.id,
        questionText,
        outcome: "answered",
        matchType: "gap_exact",
        passageId: passage.id,
        topSimilarity: null,
        latencyMs: Date.now() - startedAt,
      });
      return result;
    }
  }

  let embedding: number[];
  try {
    embedding = await embedText(questionText);
  } catch {
    throw new HttpError(503, "embedding_unavailable", "We couldn't check her recording just now. Try again.");
  }

  let rows: PassageCandidate[];
  try {
    rows = await matchPassages(admin, recipe.id, toVectorLiteral(embedding), 6);
  } catch {
    throw new HttpError(503, "embedding_unavailable", "We couldn't check her recording just now. Try again.");
  }
  const topSimilarity = rows[0]?.similarity ?? null;
  const candidates = buildGateCandidates(rows);

  const abstain = async (): Promise<AskResult> => {
    let gapId: string;
    let gapQuestionText = questionText;
    let gapCreatedAt = new Date().toISOString();
    const { data: inserted, error: insertError } = await admin
      .from("gap_questions")
      .insert({ recipe_id: recipe.id, question_text: questionText, normalized_text: normalized })
      .select("*")
      .maybeSingle();
    if (inserted) {
      gapId = inserted.id;
      gapQuestionText = inserted.question_text;
      gapCreatedAt = inserted.created_at;
    } else if (insertError?.code === "23505") {
      const { data: existing } = await admin
        .from("gap_questions")
        .select("*")
        .eq("recipe_id", recipe.id)
        .eq("normalized_text", normalized)
        .eq("status", "open")
        .maybeSingle();
      if (!existing) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
      gapId = existing.id;
      gapQuestionText = existing.question_text;
      gapCreatedAt = existing.created_at;
    } else {
      throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
    }
    await logAskEvent(admin, {
      recipeId: recipe.id,
      questionText,
      outcome: "abstained",
      matchType: null,
      passageId: null,
      topSimilarity,
      latencyMs: Date.now() - startedAt,
    });
    return {
      outcome: "abstained",
      gap: { id: gapId, questionText: gapQuestionText, createdAt: gapCreatedAt, status: "open" },
    };
  };

  if (candidates.length === 0) return abstain();

  let choice: number | null;
  try {
    choice = await choosePassage(questionText, candidates.map(gateTextFor));
  } catch {
    throw new HttpError(503, "gate_unavailable", "We couldn't check her recording just now. Try again.");
  }
  if (choice === null) return abstain();

  const chosen = candidates[choice]!;
  const matchType = chosen.kind === "gap_answer" ? "gap_answer" : "recording";
  const result = await answeredResult(recipe.audio_key, chosen, matchType);
  await logAskEvent(admin, {
    recipeId: recipe.id,
    questionText,
    outcome: "answered",
    matchType,
    passageId: chosen.id,
    topSimilarity,
    latencyMs: Date.now() - startedAt,
  });
  return result;
}
