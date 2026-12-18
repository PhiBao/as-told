import { describe, expect, it } from "vitest";
import { buildGateUserMessage, parseGateReply } from "../gate";

describe("parseGateReply", () => {
  it("accepts in-range numbers", () => {
    expect(parseGateReply("1", 3)).toBe(0);
    expect(parseGateReply(" 3 ", 3)).toBe(2);
  });
  it("accepts none", () => {
    expect(parseGateReply("none", 3)).toBeNull();
    expect(parseGateReply("None", 6)).toBeNull();
  });
  it("rejects out-of-range and garbage (service error, never abstention)", () => {
    expect(() => parseGateReply("4", 3)).toThrow("gate_unavailable");
    expect(() => parseGateReply("0", 3)).toThrow("gate_unavailable");
    expect(() => parseGateReply("the butter one", 3)).toThrow("gate_unavailable");
    expect(() => parseGateReply("", 3)).toThrow("gate_unavailable");
    expect(() => parseGateReply("1. because reasons", 3)).toThrow("gate_unavailable");
  });
});

describe("buildGateUserMessage", () => {
  it("numbers candidates in order", () => {
    const msg = buildGateUserMessage("How much butter?", ["About fifty grams.", "Then onions."]);
    expect(msg).toContain("QUESTION:\nHow much butter?");
    expect(msg).toContain("1. About fifty grams.");
    expect(msg).toContain("2. Then onions.");
  });
});
