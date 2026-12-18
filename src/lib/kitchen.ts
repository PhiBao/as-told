import type { AdminClient } from "./amplify-admin";
import { getTranscriptionJob, startTranscriptionJob } from "./aws/transcribe";
import { embedText, toVectorLiteral } from "./nebius";
import { presignGet } from "./aws/s3";
import { transcriptTextFromJson } from "./transcribe";
import { hashInviteToken, isValidInviteTokenFormat } from "./invite";
import type { RecipeRow } from "./recipes";

export interface KitchenRecipe {
  id: string;
  slug: string;
  title: string;
  cookName: string;
  isDemo: boolean;
}

export interface KitchenOpenQuestion {
  id: string;
  questionText: string;
  createdAt: string;
}

export interface KitchenAnsweredQuestion {
  id: string;
  questionText: string;
  answeredAt: string | null;
  quoteText: string | null;
  promptQuestion: string | null;
  transcriptStatus: "pending" | "ready" | "failed";
  audioUrl: string | null;
  startMs: number;
  endMs: number;
}

export interface KitchenData {
  recipe: KitchenRecipe;
  openQuestions: KitchenOpenQuestion[];
  answeredQuestions: KitchenAnsweredQuestion[];
}

export interface ResolvedKitchen {
  recipe: RecipeRow;
  isDemo: boolean;
}

/** Resolves a capability token (or the literal "demo") to its recipe. Null = show 404. */
export async function resolveKitchenRecipe(
  admin: AdminClient,
  token: string,
): Promise<ResolvedKitchen | null> {
  if (token === "demo") {
    const { data } = await admin
      .from("recipes")
      .select("*")
      .eq("is_demo", true)
      .eq("status", "ready")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    return data ? { recipe: data, isDemo: true } : null;
  }
  if (!isValidInviteTokenFormat(token)) return null;
  const { data: invite } = await admin
    .from("recipe_invites")
    .select("*")
    .eq("token_hash", hashInviteToken(token))
    .is("revoked_at", null)
    .maybeSingle();
  if (!invite) return null;
  const { data: recipe } = await admin.from("recipes").select("*").eq("id", invite.recipe_id).maybeSingle();
  if (!recipe) return null;
  return { recipe, isDemo: false };
}

export async function getKitchenData(admin: AdminClient, recipe: RecipeRow): Promise<KitchenData> {
  const { data: openRows } = await admin
    .from("gap_questions")
    .select("*")
    .eq("recipe_id", recipe.id)
    .eq("status", "open")
    .order("created_at", { ascending: false });

  const { data: answeredRows } = await admin
    .from("gap_questions")
    .select("*")
    .eq("recipe_id", recipe.id)
    .eq("status", "answered")
    .order("answered_at", { ascending: false });

  const answeredQuestions: KitchenAnsweredQuestion[] = [];
  for (const gap of answeredRows ?? []) {
    let quoteText: string | null = null;
    let promptQuestion: string | null = null;
    let transcriptStatus: KitchenAnsweredQuestion["transcriptStatus"] = "failed";
    let audioUrl: string | null = null;
    let startMs = 0;
    let endMs = 0;
    if (gap.answer_passage_id) {
      const { data: passage } = await admin
        .from("passages")
        .select("*")
        .eq("id", gap.answer_passage_id)
        .maybeSingle();
      if (passage) {
        quoteText = passage.quote_text;
        promptQuestion = passage.prompt_question;
        transcriptStatus =
          passage.transcript_status === "ready" || passage.transcript_status === "pending"
            ? passage.transcript_status
            : "failed";
        startMs = passage.start_ms;
        endMs = passage.end_ms;
        const key = passage.audio_key ?? recipe.audio_key;
        if (key) audioUrl = await presignGet(key, 3600);
      }
    }
    answeredQuestions.push({
      id: gap.id,
      questionText: gap.question_text,
      answeredAt: gap.answered_at,
      quoteText,
      promptQuestion,
      transcriptStatus,
      audioUrl,
      startMs,
      endMs,
    });
  }

  return {
    recipe: {
      id: recipe.id,
      slug: recipe.slug,
      title: recipe.title,
      cookName: recipe.cook_name,
      isDemo: recipe.is_demo,
    },
    openQuestions: (openRows ?? []).map((g) => ({
      id: g.id,
      questionText: g.question_text,
      createdAt: g.created_at,
    })),
    answeredQuestions,
  };
}

async function fetchTranscriptText(jobName: string): Promise<string> {
  const job = await getTranscriptionJob(jobName);
  const uri = job.Transcript?.TranscriptFileUri;
  if (!uri) throw new Error("transcription_failed");
  const res = await fetch(uri);
  if (!res.ok) throw new Error("transcription_failed");
  return transcriptTextFromJson(await res.json());
}

/**
 * Best-effort completion of pending gap-answer transcripts (limit per call).
 * Failures leave the passage pending for the next poll, except a FAILED
 * Transcribe job or empty speech, which marks it failed (clip stays playable).
 */
export async function reconcilePendingAnswers(
  admin: AdminClient,
  recipeId: string,
  limit = 3,
): Promise<void> {
  const { data: pending } = await admin
    .from("passages")
    .select("*")
    .eq("recipe_id", recipeId)
    .eq("kind", "gap_answer")
    .eq("transcript_status", "pending")
    .not("transcribe_job_name", "is", null)
    .order("created_at", { ascending: true })
    .limit(limit);

  for (const passage of pending ?? []) {
    try {
      const job = await getTranscriptionJob(passage.transcribe_job_name!);
      const status = job.TranscriptionJobStatus;
      if (status === "QUEUED" || status === "IN_PROGRESS") continue;
      if (status === "FAILED") {
        await admin.rpc("complete_gap_answer_transcript", {
          p_passage_id: passage.id,
          p_quote_text: null as unknown as string,
          p_retrieval_text: null as unknown as string,
          p_embedding: null as unknown as string,
          p_status: "failed",
        });
        continue;
      }
      if (status !== "COMPLETED") continue;
      const quote = await fetchTranscriptText(passage.transcribe_job_name!);
      if (!quote) {
        await admin.rpc("complete_gap_answer_transcript", {
          p_passage_id: passage.id,
          p_quote_text: null as unknown as string,
          p_retrieval_text: null as unknown as string,
          p_embedding: null as unknown as string,
          p_status: "failed",
        });
        continue;
      }
      const retrieval = passage.prompt_question ? `${passage.prompt_question}\n${quote}` : quote;
      const embedding = await embedText(retrieval);
      await admin.rpc("complete_gap_answer_transcript", {
        p_passage_id: passage.id,
        p_quote_text: quote,
        p_retrieval_text: retrieval,
        p_embedding: toVectorLiteral(embedding),
        p_status: "ready",
      });
    } catch (err) {
      console.error(
        JSON.stringify({ scope: "kitchen.reconcile", code: err instanceof Error ? err.message : "failed", passageId: passage.id }),
      );
    }
  }
}

/** Starts Transcribe for a freshly recorded answer clip. Returns resulting transcript status. */
export async function startAnswerTranscription(
  admin: AdminClient,
  passageId: string,
  audioKey: string,
): Promise<"pending" | "failed"> {
  const jobName = `as-told-answer-${passageId.slice(0, 8)}-${Date.now()}`;
  try {
    await startTranscriptionJob(jobName, audioKey);
    await admin.from("passages").update({ transcribe_job_name: jobName }).eq("id", passageId);
    return "pending";
  } catch {
    await admin.rpc("complete_gap_answer_transcript", {
      p_passage_id: passageId,
      p_quote_text: null as unknown as string,
      p_retrieval_text: null as unknown as string,
      p_embedding: null as unknown as string,
      p_status: "failed",
    });
    return "failed";
  }
}

/** Server-generated S3 key for a gap-answer clip (independent of passage id). */
export function buildAnswerKey(recipeId: string, answerUuid: string, ext: string): string {
  return `recipes/${recipeId}/answers/${answerUuid}.${ext}`;
}

export function isAnswerKeyFor(key: string, recipeId: string): boolean {
  const pattern = new RegExp(
    `^recipes/${escapeRegExp(recipeId)}/answers/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(webm|mp4|m4a|mp3|wav|ogg|flac)$`,
  );
  return pattern.test(key);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
