import { describe, expect, it } from "vitest";
import { HttpError, assertSameOrigin, getClientIp } from "../http";
import { createRecipeSchema, formatForMime, uploadRequestSchema } from "../recipes";

describe("createRecipeSchema", () => {
  it("accepts a valid recipe", () => {
    expect(
      createRecipeSchema.parse({ title: "Sunday Sauce", cookName: "Rosa", consent: true }),
    ).toMatchObject({ title: "Sunday Sauce", cookName: "Rosa" });
  });
  it("rejects missing consent and overlong titles", () => {
    expect(() => createRecipeSchema.parse({ title: "X", cookName: "Rosa", consent: false })).toThrow();
    expect(() =>
      createRecipeSchema.parse({ title: "x".repeat(81), cookName: "Rosa", consent: true }),
    ).toThrow();
    expect(() => createRecipeSchema.parse({ title: "X", cookName: "", consent: true })).toThrow();
  });
});

describe("formatForMime", () => {
  it("maps supported types including codec parameters", () => {
    expect(formatForMime("audio/webm;codecs=opus")).toEqual({
      ext: "webm",
      format: "webm",
      mime: "audio/webm",
    });
    expect(formatForMime("audio/mpeg")?.format).toBe("mp3");
    expect(formatForMime("audio/x-wav")?.format).toBe("wav");
  });
  it("rejects unsupported types", () => {
    expect(formatForMime("video/mp4")).toBeNull();
    expect(formatForMime("application/pdf")).toBeNull();
  });
  it("upload schema parses mime only", () => {
    expect(uploadRequestSchema.parse({ mimeType: "audio/mp4" })).toEqual({ mimeType: "audio/mp4" });
  });
});

describe("http helpers", () => {
  it("getClientIp takes the first forwarded hop", () => {
    const req = new Request("https://example.com/api", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.7");
    expect(getClientIp(new Request("https://example.com/"))).toBe("unknown");
  });

  it("same-origin check allows missing Origin and matching Origin, rejects mismatch", () => {
    const noOrigin = new Request("https://app.example.com/api/recipes", { method: "POST" });
    expect(() => assertSameOrigin(noOrigin)).not.toThrow();
    const matching = new Request("https://app.example.com/api/recipes", {
      method: "POST",
      headers: { origin: "https://app.example.com" },
    });
    expect(() => assertSameOrigin(matching)).not.toThrow();
    const mismatch = new Request("https://app.example.com/api/recipes", {
      method: "POST",
      headers: { origin: "https://evil.example.com" },
    });
    expect(() => assertSameOrigin(mismatch)).toThrow(HttpError);
  });
});
