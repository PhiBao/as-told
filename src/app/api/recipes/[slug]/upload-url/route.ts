import { createAdminClient } from "@/lib/amplify-admin";
import { requireUserApi } from "@/lib/auth-server";
import { presignPut } from "@/lib/aws/s3";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  handleHttpError,
  requireJsonBody,
} from "@/lib/http";
import { formatForMime, requireOwnedRecipe, uploadRequestSchema } from "@/lib/recipes";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const user = await requireUserApi();
    if (!user) throw new HttpError(401, "unauthorized", "Sign in to upload a recording.");
    assertSameOrigin(request);
    const { slug } = await params;
    const admin = createAdminClient();
    const recipe = await requireOwnedRecipe(admin, slug, user.id);
    if (recipe.status !== "draft" && recipe.status !== "failed") {
      throw new HttpError(409, "invalid_state", "This recipe is already being prepared.");
    }
    const body = await requireJsonBody(request, (d) => uploadRequestSchema.parse(d));
    const mapped = formatForMime(body.mimeType);
    if (!mapped) {
      throw new HttpError(
        400,
        "unsupported_audio",
        "That file type isn't supported. Try WebM, MP4/M4A, MP3, WAV, OGG or FLAC.",
      );
    }
    await assertRateLimit("upload-url", `user:${user.id}`, 20, 3600);
    const key = `recipes/${recipe.id}/source.${mapped.ext}`;
    const { error } = await admin
      .from("recipes")
      .update({
        audio_key: key,
        audio_format: mapped.format,
        audio_mime: mapped.mime,
        updated_at: new Date().toISOString(),
      })
      .eq("id", recipe.id);
    if (error) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
    const uploadUrl = await presignPut(key, mapped.mime, 600);
    return Response.json({
      uploadUrl,
      key,
      headers: { "Content-Type": mapped.mime },
      method: "PUT",
    });
  } catch (err) {
    return handleHttpError(err, "recipes.upload-url");
  }
}
