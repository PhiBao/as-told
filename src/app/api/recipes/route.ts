import { createAdminClient } from "@/lib/amplify-admin";
import { requireUserApi } from "@/lib/auth-server";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  handleHttpError,
  jsonError,
  requireJsonBody,
} from "@/lib/http";
import { createRecipe, createRecipeSchema } from "@/lib/recipes";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await requireUserApi();
    if (!user) throw new HttpError(401, "unauthorized", "Sign in to make a recipe.");
    assertSameOrigin(request);
    const input = await requireJsonBody(request, (d) => createRecipeSchema.parse(d));
    await assertRateLimit("create", `user:${user.id}`, 5, 3600);
    const admin = createAdminClient();
    const { slug } = await createRecipe(admin, user.id, input);
    return Response.json({ slug }, { status: 201 });
  } catch (err) {
    return handleHttpError(err, "recipes.create");
  }
}
