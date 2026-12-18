import type { AdminClient } from "./amplify-admin";

export interface PassageCandidate {
  id: string;
  kind: string;
  quoteText: string | null;
  promptQuestion: string | null;
  startMs: number;
  endMs: number;
  audioKey: string | null;
  stepIndex: number | null;
  chunkIndex: number;
  gapQuestionId: string | null;
  transcriptStatus: string;
  similarity: number | null;
}

interface MatchRow {
  id: string;
  kind: string;
  quote_text: string | null;
  prompt_question: string | null;
  start_ms: number;
  end_ms: number;
  audio_key: string | null;
  step_index: number | null;
  chunk_index: number;
  gap_question_id: string | null;
  transcript_status: string;
  similarity: number | null;
}

export async function matchPassages(
  admin: AdminClient,
  recipeId: string,
  queryEmbeddingLiteral: string,
  matchCount = 6,
): Promise<PassageCandidate[]> {
  const { data, error } = await admin.rpc("match_passages", {
    p_recipe_id: recipeId,
    p_query_embedding: queryEmbeddingLiteral,
    p_match_count: matchCount,
  });
  if (error) throw new Error("embedding_unavailable");
  return ((data ?? []) as MatchRow[]).map((r) => ({
    id: r.id,
    kind: r.kind,
    quoteText: r.quote_text,
    promptQuestion: r.prompt_question,
    startMs: r.start_ms,
    endMs: r.end_ms,
    audioKey: r.audio_key,
    stepIndex: r.step_index,
    chunkIndex: r.chunk_index,
    gapQuestionId: r.gap_question_id,
    transcriptStatus: r.transcript_status,
    similarity: r.similarity,
  }));
}

/** Text the gate model sees for a candidate passage. */
export function gateTextFor(candidate: PassageCandidate): string {
  if (candidate.kind === "gap_answer") {
    return [candidate.promptQuestion, candidate.quoteText].filter(Boolean).join("\n");
  }
  return candidate.quoteText ?? "";
}

/**
 * Candidates eligible for the LLM gate: pending gap answers and passages
 * without any text are excluded (pending answers still work through the
 * deterministic exact-gap path). Original similarity order is preserved.
 */
export function buildGateCandidates(rows: PassageCandidate[]): PassageCandidate[] {
  return rows.filter((r) => {
    if (r.kind === "gap_answer" && r.transcriptStatus !== "ready") return false;
    return gateTextFor(r).trim().length > 0;
  });
}
