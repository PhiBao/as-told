import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createAdminClient } from "@/lib/amplify-admin";
import { presignPut } from "@/lib/aws/s3";
import { buildAnswerKey, resolveKitchenRecipe } from "@/lib/kitchen";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  getClientIp,
  handleHttpError,
  jsonError,
  requireJsonBody,
} from "@/lib/http";
import { formatForMime } from "@/lib/recipes";

export const dynamic = "force-dynamic";

const startSchema = z.object({
  questionId: z.string().uuid(),
  mimeType: z.string().trim().min(1).max(100),
  durationMs: z.number().int().min(0).max(60000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    assertSameOrigin(request);
    const { token } = await params;
    const admin = createAdminClient();
    const resolved = await resolveKitchenRecipe(admin, token);
    if (!resolved) return jsonError(404, "not_found", "This kitchen link isn't active.");
    const { recipe, isDemo } = resolved;

    if (isDemo) {
      await assertRateLimit("answer-demo", `ip:${getClientIp(request)}`, 6, 600);
    } else {
      await assertRateLimit("answer-token", `ip:${getClientIp(request)}`, 20, 600);
    }

    const body = await requireJsonBody(request, (d) => startSchema.parse(d));
    const { data: gap } = await admin
      .from("gap_questions")
      .select("id,status")
      .eq("id", body.questionId)
      .eq("recipe_id", recipe.id)
      .maybeSingle();
    if (!gap) throw new HttpError(404, "not_found", "We couldn't find that question.");
    if (gap.status !== "open") {
      throw new HttpError(409, "question_not_open", "That question has already been answered.");
    }
    const mapped = formatForMime(body.mimeType);
    if (!mapped) {
      throw new HttpError(400, "unsupported_audio", "That recording type isn't supported.");
    }
    const audioKey = buildAnswerKey(recipe.id, randomUUID(), mapped.ext);
    const uploadUrl = await presignPut(audioKey, mapped.mime, 600);
    return Response.json({
      uploadUrl,
      audioKey,
      headers: { "Content-Type": mapped.mime },
      method: "PUT",
    });
  } catch (err) {
    return handleHttpError(err, "kitchen.answers.start");
  }
}
