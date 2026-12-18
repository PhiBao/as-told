import { describe, expect, it } from "vitest";
import sampleJson from "../../../fixtures/test/transcribe-sample.json";
import { parseTranscriptItems, tokensToText, transcriptTextFromJson } from "../transcribe";

describe("parseTranscriptItems", () => {
  it("joins the sample transcript exactly", () => {
    expect(transcriptTextFromJson(sampleJson)).toBe(
      "Butter goes in first. Then the onions, nice and slow.",
    );
  });

  it("carries word timestamps in ms", () => {
    const tokens = parseTranscriptItems(sampleJson);
    expect(tokens[0]).toEqual({ text: "Butter", startMs: 0, endMs: 400 });
    expect(tokens[3]).toEqual({ text: "first.", startMs: 800, endMs: 1000 });
    expect(tokensToText(tokens)).toContain("onions,");
  });

  it("attaches an opening quote to the next word", () => {
    const tokens = parseTranscriptItems({
      results: {
        items: [
          { type: "punctuation", alternatives: [{ content: '"' }] },
          { type: "pronunciation", start_time: "0.1", end_time: "0.3", alternatives: [{ content: "Hello" }] },
          { type: "punctuation", alternatives: [{ content: '"' }] },
        ],
      },
    });
    expect(tokensToText(tokens)).toBe('"Hello"');
  });

  it("throws empty_transcript when there is no speech", () => {
    expect(() => parseTranscriptItems({ results: { items: [] } })).toThrow("empty_transcript");
    expect(() =>
      parseTranscriptItems({
        results: { items: [{ type: "punctuation", alternatives: [{ content: "." }] }] },
      }),
    ).toThrow("empty_transcript");
  });
});
