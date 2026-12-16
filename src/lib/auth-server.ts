import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";

export interface CurrentUser {
  id: string;
  email: string;
  name?: string | null;
}

function userFromSession(data: unknown): CurrentUser | null {
  const d = data as {
    session?: { user?: { id?: unknown; email?: unknown; name?: unknown } } | null;
    user?: { id?: unknown; email?: unknown; name?: unknown } | null;
  } | null;
  const u = d?.session?.user ?? d?.user;
  if (!u || typeof u.id !== "string") return null;
  return {
    id: u.id,
    email: typeof u.email === "string" ? u.email : "",
    name: typeof u.name === "string" ? u.name : null,
  };
}

/** Reads the signed-in user from the request cookie session (server-only). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) return null;
  try {
    const auth = createServerAuth({
      baseUrl: `${baseUrl}/auth`,
      publishableKey,
      cookies: await cookies(),
    });
    const { data } = await auth.getSession();
    const fromSession = userFromSession(data);
    if (fromSession) return fromSession;
    const { data: userData } = await auth.getUser();
    return userFromSession({ user: userData });
  } catch {
    return null;
  }
}

/** For pages: redirect signed-out visitors to /signin with a safe return path. */
export async function requireUserPage(nextPath = "/recipes"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/signin?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

/** For route handlers: null means the caller must return 401. */
export async function requireUserApi(): Promise<CurrentUser | null> {
  return getCurrentUser();
}
