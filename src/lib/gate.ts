import { gateChoose } from "./nebius";

/** Validates a raw gate reply. Returns a 0-based index, or null for "none". Throws on anything invalid. */
export function parseGateReply(reply: string, candidateCount: number): number | null {
  const trimmed = reply.trim().toLowerCase();
  if (trimmed === "none") return null;
  if (!/^[1-9]\d*$/.test(trimmed)) throw new Error("gate_unavailable");
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 1 || n > candidateCount) throw new Error("gate_unavailable");
  return n - 1;
}

export function buildGateUserMessage(question: string, candidateTexts: string[]): string {
  return `QUESTION:\n${question}\n\nCANDIDATE PASSAGES:\n${candidateTexts
    .map((t, i) => `${i + 1}. ${t}`)
    .join("\n")}`;
}

/**
 * Picks the single candidate passage that explicitly answers the question,
 * or null when none does. Transport/parse failures throw gate_unavailable
 * (callers surface a retryable service error, never abstention) — the model
 * can only choose among server-provided candidates; it writes no answer text.
 */
export async function choosePassage(
  question: string,
  candidateTexts: string[],
): Promise<number | null> {
  if (candidateTexts.length === 0) return null;
  const reply = await gateChoose(question, candidateTexts.map((text) => ({ text })));
  return parseGateReply(reply, candidateTexts.length);
}
