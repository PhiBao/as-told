import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import type { Database } from "./db.types";
import { getServerEnv } from "./env";

/**
 * Service-role Data API client. Signed requests run as PostgreSQL
 * `service_role` and bypass RLS, so callers MUST perform ownership/session
 * checks before using this client. Server-only: never import from browser
 * code or expose via NEXT_PUBLIC_* variables.
 */
export function createAdminClient() {
  const env = getServerEnv();
  return createClient<Database>(env.AMPLIFY_BACKEND_URL, {
    awsCredentialsProvider: fromNodeProviderChain(),
  });
}

export type AdminClient = ReturnType<typeof createAdminClient>;
