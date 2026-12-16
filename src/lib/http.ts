import { createHash } from "node:crypto";
import { createAdminClient } from "./amplify-admin";
import { getServerEnv } from "./env";

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function jsonError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export function handleHttpError(err: unknown, scope: string): Response {
  if (err instanceof HttpError) {
    return jsonError(err.status, err.code, err.message);
  }
  console.error(JSON.stringify({ scope, code: "internal_error", message: String(err).slice(0, 200) }));
  return jsonError(500, "internal_error", "Something went wrong. Try again.");
}

/** Same-origin check: when an Origin header is present it must match this host. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  let expected: string;
  try {
    expected = new URL(request.url).origin;
  } catch {
    return;
  }
  if (origin !== expected) {
    throw new HttpError(403, "invalid_origin", "This request did not come from the app.");
  }
}

export async function requireJsonBody<T>(request: Request, parse: (data: unknown) => T): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new HttpError(415, "unsupported_media_type", "Expected a JSON request.");
  }
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    throw new HttpError(400, "invalid_json", "That request couldn't be read. Try again.");
  }
  try {
    return parse(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Please check the details and try again.";
    throw new HttpError(400, "invalid_input", message);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/**
 * DB-backed fixed-window limiter. Keys are salted hashes — raw IPs/user IDs
 * are never stored. Throws HttpError 503 on limiter failure (fail closed).
 */
export async function consumeRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const env = getServerEnv();
  const bucketKey = createHash("sha256")
    .update(`${env.RATE_LIMIT_SALT}:${identifier}:${scope}`)
    .digest("hex");
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_rate_limit", {
    p_bucket_key: bucketKey,
    p_window_seconds: windowSeconds,
    p_limit: limit,
  });
  if (error) {
    throw new HttpError(503, "rate_limiter_unavailable", "Too many requests right now. Try again in a moment.");
  }
  return data === true;
}

export async function assertRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const ok = await consumeRateLimit(scope, identifier, limit, windowSeconds);
  if (!ok) {
    throw new HttpError(429, "rate_limited", "You're going a little fast. Wait a moment and try again.");
  }
}
