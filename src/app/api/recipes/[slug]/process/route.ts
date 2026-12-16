import { createAdminClient } from "@/lib/amplify-admin";
import { requireUserApi } from "@/lib/auth-server";
import { headObject } from "@/lib/aws/s3";
import { getTranscriptionJob, startTranscriptionJob } from "@/lib/aws/transcribe";
import { HttpError, assertSameOrigin, handleHttpError } from "@/lib/http";
import { requireOwnedRecipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const user = await requireUserApi();
    if (!user) throw new HttpError(401, "unauthorized", "Sign in to prepare this recipe.");
    assertSameOrigin(request);
    const { slug } = await params;
    const admin = createAdminClient();
    const recipe = await requireOwnedRecipe(admin, slug, user.id);

    if (!recipe.audio_key) {
      throw new HttpError(400, "missing_audio", "Upload the recording first.");
    }

    let size: number;
    try {
      size = (await headObject(recipe.audio_key)).contentLength;
    } catch {
      throw new HttpError(400, "upload_missing", "We couldn't find that recording. Upload it again.");
    }
    if (size > MAX_AUDIO_BYTES) {
      await admin
        .from("recipes")
        .update({ status: "failed", processing_error: "file_too_large", updated_at: new Date().toISOString() })
        .eq("id", recipe.id);
      throw new HttpError(400, "file_too_large", "That recording is larger than 50 MB. Try a shorter file.");
    }

    if (recipe.status === "ready") return Response.json({ status: "ready" });
    if (recipe.status === "processing" || recipe.status === "finalizing") {
      return Response.json({ status: recipe.status });
    }

    // Failed recipes may resume from a completed Transcribe job.
    if (recipe.status === "failed" && recipe.transcribe_job_name) {
      try {
        const prior = await getTranscriptionJob(recipe.transcribe_job_name);
        if (prior.TranscriptionJobStatus === "COMPLETED") {
          await admin
            .from("recipes")
            .update({ status: "processing", processing_error: null, updated_at: new Date().toISOString() })
            .eq("id", recipe.id);
          return Response.json({ status: "processing" });
        }
        if (prior.TranscriptionJobStatus === "QUEUED" || prior.TranscriptionJobStatus === "IN_PROGRESS") {
          await admin
            .from("recipes")
            .update({ status: "processing", processing_error: null, updated_at: new Date().toISOString() })
            .eq("id", recipe.id);
          return Response.json({ status: "processing" });
        }
      } catch {
        // Fall through and start a fresh job.
      }
    }

    const jobName = `as-told-${recipe.id.slice(0, 8)}-${Date.now()}`;
    await startTranscriptionJob(jobName, recipe.audio_key);
    const { error } = await admin
      .from("recipes")
      .update({
        status: "processing",
        transcribe_job_name: jobName,
        processing_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", recipe.id);
    if (error) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
    return Response.json({ status: "processing" });
  } catch (err) {
    return handleHttpError(err, "recipes.process");
  }
}
