import { describe, expect, it } from "vitest";
import { chunkTokens, type PassageDraft } from "../chunking";
import type { WordToken } from "../transcribe";

function word(text: string, startMs: number, endMs: number): WordToken {
  return { text, startMs, endMs };
}

/** Builds tokens at 200ms per word separated by 50ms gaps, from `start`. */
function sentence(words: string[], start: number, wordMs = 200, gapMs = 50): WordToken[] {
  return words.map((w, i) => word(w, start + i * (wordMs + gapMs), start + i * (wordMs + gapMs) + wordMs));
}

function endOf(tokens: WordToken[]): number {
  return tokens[tokens.length - 1]!.endMs;
}

describe("chunkTokens", () => {
  it("splits sentences on terminal punctuation", () => {
    const a = sentence(["Butter", "goes", "in", "first."], 0);
    const b = sentence(["Then", "the", "onions."], endOf(a) + 500);
    const result = chunkTokens([...a, ...b]);
    const all = result.passages.map((p) => p.quote_text).join(" ");
    expect(all).toBe("Butter goes in first. Then the onions.");
  });

  it("splits sentences on a pause over 2000ms", () => {
    const a = sentence(["Stir", "it", "gently"], 0);
    const b = sentence(["Now", "add", "salt."], endOf(a) + 3000);
    const result = chunkTokens([...a, ...b]);
    expect(result.passages.some((p) => p.quote_text.includes("Now add salt."))).toBe(true);
  });

  it("merges tiny sentences into the next when the gap is small", () => {
    const a = sentence(["Yes."], 0);
    const b = sentence(["Then", "we", "wait", "patiently."], endOf(a) + 400);
    const result = chunkTokens([...a, ...b]);
    expect(result.passages[0]!.quote_text).toContain("Yes. Then we wait patiently.");
  });

  it("splits a >24 word sentence near 14 words at a comma", () => {
    const words = Array.from({ length: 40 }, (_, i) => `w${i}`);
    words[13] = "w13,";
    words[39] = "w39.";
    const tokens = sentence(words, 0, 150, 30);
    const result = chunkTokens(tokens);
    expect(result.passages.length).toBeGreaterThanOrEqual(2);
    expect(result.passages.every((p) => p.quote_text.split(" ").length <= 24)).toBe(true);
    expect(result.passages[0]!.quote_text.endsWith("w13,")).toBe(true);
    expect(result.passages[0]!.quote_text.split(" ")).toHaveLength(14);
  });

  it("creates a new step after a pause of at least 2500ms between passages", () => {
    const a = sentence(["Chop", "the", "onions", "finely."], 0);
    const b = sentence(["Heat", "the", "pan", "now."], endOf(a) + 4000);
    const result = chunkTokens([...a, ...b]);
    const stepOf = (needle: string) =>
      result.passages.find((p: PassageDraft) => p.quote_text.includes(needle))?.step_index;
    expect(stepOf("Chop")).toBe(1);
    expect(stepOf("Heat")).toBe(2);
    expect(result.stepsCount).toBe(2);
  });

  it("caps steps at 3 passages", () => {
    // Five 20-word sentences with 2100ms gaps: sentence split (pause>2000),
    // passages stay separate (two sentences = 40 words > 24 max), and the
    // 2100ms gap is below the 2500ms step-pause break, so only the
    // MAX_STEP_PASSAGES=3 cap (and step duration) can force new steps.
    const parts: WordToken[] = [];
    let t = 0;
    for (let s = 0; s < 5; s++) {
      const words = Array.from({ length: 20 }, (_, i) => `s${s}w${i}`);
      words[19] = `s${s}w19.`;
      const sent = sentence(words, t, 150, 30);
      parts.push(...sent);
      t = endOf(sent) + 2100;
    }
    const result = chunkTokens(parts);
    expect(result.passages.length).toBe(5);
    expect(result.passages.map((p) => p.step_index)).toEqual([1, 1, 1, 2, 2]);
  });

  it("uses verbatim joined text with ms boundaries", () => {
    const a = sentence(["Add", "two", "cups."], 1000);
    const result = chunkTokens(a);
    expect(result.passages).toHaveLength(1);
    expect(result.passages[0]).toMatchObject({
      chunk_index: 0,
      step_index: 1,
      quote_text: "Add two cups.",
      start_ms: 1000,
      end_ms: endOf(a),
    });
    expect(result.durationMs).toBe(endOf(a) + 500);
  });

  it("throws on empty input", () => {
    expect(() => chunkTokens([])).toThrow("empty_transcript");
  });
});
