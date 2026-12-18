import { createHash, randomBytes } from "node:crypto";

/** Invite tokens are 32 random bytes, base64url-encoded (43 chars). Only the SHA-256 hash is stored. */
export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isValidInviteTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
