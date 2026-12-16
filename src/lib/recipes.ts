import { z } from "zod";
import type { AdminClient } from "./amplify-admin";
import { HttpError, jsonError } from "./http";
import { slugify } from "./normalization";
import type { AudioFormat } from "./aws/transcribe";

export const createRecipeSchema = z.object({
  title: z.string().trim().min(1, "Give the dish a name.").max(80),
  cookName: z.string().trim().min(1, "Tell us the cook's name.").max(60),
  consent: z.literal(true, { message: "Please confirm you have permission to record." }),
});

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;

export const uploadRequestSchema = z.object({
  mimeType: z.string().trim().min(1).max(100),
});

const MIME_TO_FORMAT: Record<string, AudioFormat> = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/mp3": "mp3",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
  "audio/x-flac": "flac",
};

export function baseMime(mimeType: string): string {
  return mimeType.split(";")[0]!.trim().toLowerCase();
}

export function formatForMime(mimeType: string): { ext: AudioFormat; format: AudioFormat; mime: string } | null {
  const mime = baseMime(mimeType);
  const format = MIME_TO_FORMAT[mime];
  if (!format) return null;
  return { ext: format, format, mime };
}

export function notFound(): Response {
  return jsonError(404, "not_found", "We couldn't find that recipe.");
}

export async function getRecipeBySlug(admin: AdminClient, slug: string) {
  const { data, error } = await admin.from("recipes").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
  return data;
}

export type RecipeRow = NonNullable<Awaited<ReturnType<typeof getRecipeBySlug>>>;

/** Owner-only lookup: non-owners and unknown slugs both surface as 404. */
export async function requireOwnedRecipe(
  admin: AdminClient,
  slug: string,
  userId: string,
): Promise<RecipeRow> {
  const recipe = await getRecipeBySlug(admin, slug);
  if (!recipe || recipe.owner_id !== userId) {
    throw new HttpError(404, "not_found", "We couldn't find that recipe.");
  }
  return recipe;
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6).padEnd(4, "0");
}

export async function createRecipe(
  admin: AdminClient,
  ownerId: string,
  input: CreateRecipeInput,
): Promise<{ slug: string }> {
  const base = slugify(input.title);
  for (let attempt = 0; attempt < 6; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomSuffix()}`;
    const { error } = await admin.from("recipes").insert({
      slug,
      owner_id: ownerId,
      title: input.title,
      cook_name: input.cookName,
      status: "draft",
      is_demo: false,
      duration_ms: 0,
    });
    if (!error) return { slug };
    if (error.code !== "23505") {
      throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
    }
  }
  throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
}
