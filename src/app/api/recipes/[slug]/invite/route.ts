import { createAdminClient } from "@/lib/amplify-admin";
import { requireUserApi } from "@/lib/auth-server";
import { generateInviteToken, hashInviteToken } from "@/lib/invite";
import {
  HttpError,
  assertRateLimit,
  assertSameOrigin,
  handleHttpError,
} from "@/lib/http";
import { requireOwnedRecipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const user = await requireUserApi();
    if (!user) throw new HttpError(401, "unauthorized", "Sign in to create a cook link.");
    assertSameOrigin(request);
    const { slug } = await params;
    const admin = createAdminClient();
    const recipe = await requireOwnedRecipe(admin, slug, user.id);
    await assertRateLimit("invite", `user:${user.id}`, 20, 3600);

    const now = new Date().toISOString();
    const { error: revokeError } = await admin
      .from("recipe_invites")
      .update({ revoked_at: now })
      .eq("recipe_id", recipe.id)
      .is("revoked_at", null);
    if (revokeError) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");

    const token = generateInviteToken();
    const { error: insertError } = await admin.from("recipe_invites").insert({
      recipe_id: recipe.id,
      token_hash: hashInviteToken(token),
    });
    if (insertError) throw new HttpError(500, "internal_error", "Something went wrong. Try again.");

    const origin = new URL(request.url).origin;
    return Response.json({ url: `${origin}/kitchen/${token}` });
  } catch (err) {
    return handleHttpError(err, "recipes.invite");
  }
}
