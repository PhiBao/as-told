import { describe, expect, it } from "vitest";
import { buildAnswerKey, isAnswerKeyFor } from "../kitchen";

const RECIPE = "11111111-2222-3333-4444-555555555555";
const UUID = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

describe("answer audio keys", () => {
  it("builds the canonical key shape", () => {
    expect(buildAnswerKey(RECIPE, UUID, "wav")).toBe(`recipes/${RECIPE}/answers/${UUID}.wav`);
  });

  it("accepts only keys for that recipe with a uuid and allowed extension", () => {
    expect(isAnswerKeyFor(buildAnswerKey(RECIPE, UUID, "webm"), RECIPE)).toBe(true);
    expect(isAnswerKeyFor(buildAnswerKey(RECIPE, UUID, "mp3"), RECIPE)).toBe(true);
    expect(isAnswerKeyFor(buildAnswerKey(RECIPE, UUID, "exe"), RECIPE)).toBe(false);
    expect(
      isAnswerKeyFor(buildAnswerKey("99999999-8888-7777-6666-555555555555", UUID, "wav"), RECIPE),
    ).toBe(false);
    expect(isAnswerKeyFor(`recipes/${RECIPE}/answers/not-a-uuid.wav`, RECIPE)).toBe(false);
    expect(isAnswerKeyFor(`recipes/${RECIPE}/source.wav`, RECIPE)).toBe(false);
    expect(isAnswerKeyFor(`../recipes/${RECIPE}/answers/${UUID}.wav`, RECIPE)).toBe(false);
  });
});
