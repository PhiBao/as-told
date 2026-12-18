import { describe, expect, it } from "vitest";
import { buildGateCandidates, gateTextFor, type PassageCandidate } from "../retrieval";

function candidate(overrides: Partial<PassageCandidate>): PassageCandidate {
  return {
    id: "p1",
    kind: "recording",
    quoteText: "Butter goes in first.",
    promptQuestion: null,
    startMs: 0,
    endMs: 1000,
    audioKey: null,
    stepIndex: 1,
    chunkIndex: 0,
    gapQuestionId: null,
    transcriptStatus: "ready",
    similarity: 0.9,
    ...overrides,
  };
}

describe("buildGateCandidates", () => {
  it("keeps recording passages with quotes, in order", () => {
    const rows = [candidate({ id: "a" }), candidate({ id: "b", quoteText: "Then onions." })];
    expect(buildGateCandidates(rows).map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("excludes pending gap answers but keeps ready ones", () => {
    const pending = candidate({
      id: "pending",
      kind: "gap_answer",
      quoteText: null,
      promptQuestion: "Can I use honey?",
      transcriptStatus: "pending",
    });
    const ready = candidate({
      id: "ready",
      kind: "gap_answer",
      quoteText: "Yes, half as much honey.",
      promptQuestion: "Can I use honey?",
      transcriptStatus: "ready",
    });
    expect(buildGateCandidates([pending, ready]).map((r) => r.id)).toEqual(["ready"]);
  });

  it("excludes empty-text passages", () => {
    expect(buildGateCandidates([candidate({ quoteText: "  " })])).toEqual([]);
    expect(buildGateCandidates([candidate({ quoteText: null })])).toEqual([]);
  });

  it("gate text for gap answers includes the prompt question", () => {
    const ready = candidate({
      kind: "gap_answer",
      quoteText: "Yes, half as much.",
      promptQuestion: "Can I use honey?",
    });
    expect(gateTextFor(ready)).toBe("Can I use honey?\nYes, half as much.");
  });
});
