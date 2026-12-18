import { z } from "zod";

const serverEnvSchema = z.object({
  AMPLIFY_BACKEND_URL: z.string().min(1),
  BUCKET_NAME: z.string().min(1),
  BUCKET_REGION: z.string().min(1),
  TOKENFACTORY_API_KEY: z.string().min(1),
  NEBIUS_BASE_URL: z.string().min(1).default("https://api.tokenfactory.nebius.com/v1"),
  NEBIUS_EMBED_MODEL: z.string().min(1).default("Qwen/Qwen3-Embedding-8B"),
  NEBIUS_GATE_MODEL: z.string().min(1).default("Qwen/Qwen3-30B-A3B-Instruct-2507"),
  TRANSCRIBE_REGION: z.string().min(1),
  TRANSCRIBE_DATA_ACCESS_ROLE_ARN: z.string().min(1),
  RATE_LIMIT_SALT: z.string().min(1),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Lazily validated server env. Never call at module scope: `next build`
 * imports route modules to collect page data, including on machines where
 * Amplify-injected variables are absent.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => String(i.path[0] ?? "unknown")).join(", ");
    throw new Error(`Missing server environment variables: ${missing}`);
  }
  return parsed.data;
}
