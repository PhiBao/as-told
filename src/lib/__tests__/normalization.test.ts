import { describe, expect, it } from "vitest";
import { normalizeQuestion, slugify } from "../normalization";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Rosa's Sunday Sauce!")).toBe("rosa-s-sunday-sauce");
  });
  it("collapses repeated separators and trims", () => {
    expect(slugify("  --Hello   World--  ")).toBe("hello-world");
  });
  it("falls back to recipe for empty input", () => {
    expect(slugify("!!!")).toBe("recipe");
    expect(slugify("")).toBe("recipe");
  });
  it("limits length to 40 chars without a trailing hyphen", () => {
    const out = slugify("a".repeat(39) + " bbbb");
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out.endsWith("-")).toBe(false);
  });
});

describe("normalizeQuestion", () => {
  it("normalizes case, whitespace and trailing punctuation", () => {
    expect(normalizeQuestion("  How MUCH   butter?! ")).toBe("how much butter");
    expect(normalizeQuestion("Can I use honey instead of sugar?")).toBe(
      "can i use honey instead of sugar",
    );
  });
  it("makes re-asked questions identical", () => {
    expect(normalizeQuestion("How much butter?")).toBe(normalizeQuestion("how much   butter"));
  });
});
