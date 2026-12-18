import { z } from "zod";
import { createAdminClient } from "@/lib/amplify-admin";
import { presignGet, headObject } from "@/lib/aws/s3";
import {
  isAnswerKeyFor,
  resolveKitchenRecipe,
  startAnswerTranscription,
} from "@/lib/kitchen";
import { embedText, toVectorLiteral } from "@/lib/nebius";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  getClientIp,
  handleHttpError,
  jsonError,
  requireJsonBody,
} from "@/lib/http";

export const dynamic = "force-dynamic";

const completeSchema = z.object({
  questionId: z.string().uuid(),
  audioKey: z.string().min(1).max(200),
  durationMs: z.number().int().min(0).max(60000),
});

const MAX_ANSWER_BYTES = 5 * 1024 * 1024;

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

    const body = await requireJsonBody(request, (d) => completeSchema.parse(d));
    if (!isAnswerKeyFor(body.audioKey, recipe.id)) {
      throw new HttpError(400, "invalid_audio_key", "That recording doesn't belong to this recipe.");
    }
    const { data: gap } = await admin
      .from("gap_questions")
      .select("*")
      .eq("id", body.questionId)
      .eq("recipe_id", recipe.id)
      .maybeSingle();
    if (!gap) throw new HttpError(404, "not_found", "We couldn't find that question.");
    if (gap.status !== "open") {
      throw new HttpError(409, "question_not_open", "That question has already been answered.");
    }

    let size: number;
    try {
      size = (await headObject(body.audioKey)).contentLength;
    } catch {
      throw new HttpError(400, "upload_missing", "We couldn't find that recording. Record it again.");
    }
    if (size > MAX_ANSWER_BYTES) {
      throw new HttpError(400, "file_too_large", "That recording is larger than 5 MB.");
    }

    let embedding: number[];
    try {
      embedding = await embedText(gap.question_text);
    } catch {
      throw new HttpError(503, "embedding_unavailable", "We couldn't save that answer just now. Try again.");
    }

    const { data: passageId, error } = await admin.rpc("create_gap_answer_passage", {
      p_gap_question_id: gap.id,
      p_audio_key: body.audioKey,
      p_duration_ms: Math.min(Math.max(body.durationMs, 0), 60000),
      p_embedding: toVectorLiteral(embedding),
    });
    if (error) {
      if (error.message.includes("question_not_open")) {
        throw new HttpError(409, "question_not_open", "That question has already been answered.");
      }
      throw new HttpError(500, "internal_error", "Something went wrong. Try again.");
    }

    const transcriptStatus = await startAnswerTranscription(admin, String(passageId), body.audioKey);
    const audioUrl = await presignGet(body.audioKey, 3600);
    return Response.json({
      answer: {
        passageId: String(passageId),
        questionId: gap.id,
        audioUrl,
        quote: null,
        transcriptStatus,
        questionText: gap.question_text,
      },
    });
  } catch (err) {
    return handleHttpError(err, "kitchen.answers.complete");
  }
}
