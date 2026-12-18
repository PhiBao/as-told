import { describe, expect, it } from "vitest";
import { generateInviteToken, hashInviteToken, isValidInviteTokenFormat } from "../invite";

describe("invite tokens", () => {
  it("generates 43-char base64url tokens", () => {
    const token = generateInviteToken();
    expect(token).toHaveLength(43);
    expect(isValidInviteTokenFormat(token)).toBe(true);
  });

  it("hashes deterministically to 64 hex chars", () => {
    const a = hashInviteToken("test-token-value");
    const b = hashInviteToken("test-token-value");
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInviteToken("other")).not.toBe(a);
  });

  it("rejects malformed tokens", () => {
    expect(isValidInviteTokenFormat("short")).toBe(false);
    expect(isValidInviteTokenFormat("a".repeat(42))).toBe(false);
    expect(isValidInviteTokenFormat("a".repeat(44))).toBe(false);
    expect(isValidInviteTokenFormat(`${"a".repeat(42)}!`)).toBe(false);
    expect(isValidInviteTokenFormat("demo")).toBe(false);
  });
});
