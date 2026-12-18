import { createAdminClient } from "./amplify-admin";
import { embedText, toVectorLiteral } from "./nebius";
import { getTranscriptionJob } from "./aws/transcribe";
import { chunkTokens } from "./chunking";
import type { Json } from "./db.types";
import { parseTranscriptItems } from "./transcribe";

async function fetchTranscriptJson(jobName: string): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const job = await getTranscriptionJob(jobName);
    const uri = job.Transcript?.TranscriptFileUri;
    if (!uri) throw new Error("transcription_failed");
    const res = await fetch(uri);
    if (res.ok) return res.json();
    // Temporary URI may have expired; re-fetch the job once for a fresh URI.
  }
  throw new Error("transcription_failed");
}

export interface FinalizeResult {
  passagesCount: number;
  stepsCount: number;
  durationMs: number;
}

/**
 * Completes a recipe whose Transcribe job is COMPLETED: parse word
 * timestamps, chunk deterministically, embed every passage, then persist
 * atomically through the finalize_recipe_passages RPC. Any failure leaves
 * the recipe retryable (caller marks it failed with a safe error code).
 * Transcript text is never logged.
 */
export async function finalizeRecipe(recipe: {
  id: string;
  transcribe_job_name: string | null;
}): Promise<FinalizeResult> {
  if (!recipe.transcribe_job_name) throw new Error("transcription_failed");
  const json = await fetchTranscriptJson(recipe.transcribe_job_name);
  const tokens = parseTranscriptItems(json); // throws empty_transcript
  const chunked = chunkTokens(tokens);

  const payload: Record<string, unknown>[] = [];
  const BATCH = 4;
  for (let i = 0; i < chunked.passages.length; i += BATCH) {
    const batch = chunked.passages.slice(i, i + BATCH);
    const embeddings = await Promise.all(batch.map((p) => embedText(p.quote_text)));
    batch.forEach((passage, j) => {
      payload.push({
        step_index: passage.step_index,
        chunk_index: passage.chunk_index,
        quote_text: passage.quote_text,
        retrieval_text: passage.retrieval_text,
        start_ms: passage.start_ms,
        end_ms: passage.end_ms,
        embedding: toVectorLiteral(embeddings[j]!),
      });
    });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("finalize_recipe_passages", {
    p_recipe_id: recipe.id,
    p_passages: payload as unknown as Json,
    p_duration_ms: chunked.durationMs,
  });
  if (error) throw new Error("processing_failed");
  return {
    passagesCount: typeof data === "number" ? data : payload.length,
    stepsCount: chunked.stepsCount,
    durationMs: chunked.durationMs,
  };
}

export function processingErrorCode(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  if (message === "empty_transcript") return "empty_speech";
  if (message === "embedding_failed") return "embedding_failed";
  return "processing_failed";
}
