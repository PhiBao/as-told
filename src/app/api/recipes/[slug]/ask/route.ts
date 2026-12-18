import { z } from "zod";
import { askQuestion } from "@/lib/ask";
import { requireUserApi } from "@/lib/auth-server";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  getClientIp,
  handleHttpError,
  requireJsonBody,
} from "@/lib/http";

export const dynamic = "force-dynamic";

const askSchema = z.object({
  question: z.string(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    assertSameOrigin(request);
    const { slug } = await params;
    const body = await requireJsonBody(request, (d) => askSchema.parse(d));
    await assertRateLimit("ask", `ip:${getClientIp(request)}`, 40, 60);
    const user = await requireUserApi();
    const result = await askQuestion({ slug, question: body.question, userId: user?.id ?? null });
    return Response.json(result);
  } catch (err) {
    if (err instanceof HttpError && err.code === "internal_error") {
      console.error(JSON.stringify({ scope: "recipes.ask", code: "internal_error" }));
    }
    return handleHttpError(err, "recipes.ask");
  }
}
