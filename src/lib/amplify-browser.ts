import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./db.types";

let cached: ReturnType<typeof createClient<Database>> | undefined;

/**
 * Browser client. `sessionStore: 'cookie'` keeps the session in a first-party
 * cookie on the app host so server code can read it via createServerAuth
 * (deployed backends otherwise use token mode in localStorage).
 */
export function getBrowserClient() {
  if (!cached) {
    cached = createClient<Database>(
      process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL!,
      process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
      { auth: { sessionStore: "cookie" } },
    );
  }
  return cached;
}
