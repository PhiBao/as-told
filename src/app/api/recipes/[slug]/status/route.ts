import { createAdminClient } from "@/lib/amplify-admin";
import { requireUserApi } from "@/lib/auth-server";
import { getTranscriptionJob } from "@/lib/aws/transcribe";
import { finalizeRecipe, processingErrorCode } from "@/lib/ingest";
import { HttpError, handleHttpError } from "@/lib/http";
import { requireOwnedRecipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const user = await requireUserApi();
    if (!user) throw new HttpError(401, "unauthorized", "Sign in to check on this recipe.");
    const { slug } = await params;
    const admin = createAdminClient();
    const recipe = await requireOwnedRecipe(admin, slug, user.id);

    if (recipe.status === "ready") return Response.json({ status: "ready", slug });
    if (recipe.status === "failed") {
      return Response.json({ status: "failed", error: recipe.processing_error ?? "processing_failed" });
    }
    if (recipe.status === "draft") return Response.json({ status: "draft", slug });
    if (recipe.status === "finalizing") {
      return Response.json({ status: "processing", stage: "writing" });
    }

    // status === "processing": consult Transcribe.
    if (!recipe.transcribe_job_name) {
      return Response.json({ status: "processing", stage: "transcribing" });
    }
    const job = await getTranscriptionJob(recipe.transcribe_job_name).catch(() => null);
    const jobStatus = job?.TranscriptionJobStatus;
    if (jobStatus === "FAILED") {
      await admin
        .from("recipes")
        .update({ status: "failed", processing_error: "transcription_failed", updated_at: new Date().toISOString() })
        .eq("id", recipe.id);
      return Response.json({ status: "failed", error: "transcription_failed" });
    }
    if (jobStatus !== "COMPLETED") {
      return Response.json({ status: "processing", stage: "transcribing" });
    }

    // Job COMPLETED: atomically claim finalization, then run the pipeline.
    const { data: claimed, error: claimError } = await admin
      .from("recipes")
      .update({ status: "finalizing", updated_at: new Date().toISOString() })
      .eq("id", recipe.id)
      .eq("status", "processing")
      .select("id");
    if (claimError) {
      console.error(
        JSON.stringify({ scope: "recipes.ingest.claim", code: claimError.code ?? "claim_failed", recipeId: recipe.id }),
      );
    }
    if (!claimed || claimed.length === 0) {
      const { data: fresh } = await admin.from("recipes").select("status,processing_error").eq("id", recipe.id).maybeSingle();
      if (fresh?.status === "ready") return Response.json({ status: "ready", slug });
      if (fresh?.status === "failed") {
        return Response.json({ status: "failed", error: fresh.processing_error ?? "processing_failed" });
      }
      return Response.json({ status: "processing", stage: "writing" });
    }

    try {
      await finalizeRecipe({ id: recipe.id, transcribe_job_name: recipe.transcribe_job_name });
      return Response.json({ status: "ready", slug });
    } catch (err) {
      const code = processingErrorCode(err);
      console.error(
        JSON.stringify({ scope: "recipes.ingest", code, recipeId: recipe.id }),
      );
      await admin
        .from("recipes")
        .update({ status: "failed", processing_error: code, updated_at: new Date().toISOString() })
        .eq("id", recipe.id);
      return Response.json({ status: "failed", error: code });
    }
  } catch (err) {
    return handleHttpError(err, "recipes.status");
  }
}
