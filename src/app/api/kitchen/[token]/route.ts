import { createAdminClient } from "@/lib/amplify-admin";
import { getKitchenData, reconcilePendingAnswers, resolveKitchenRecipe } from "@/lib/kitchen";
import { handleHttpError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const admin = createAdminClient();
    const resolved = await resolveKitchenRecipe(admin, token);
    if (!resolved) {
      return jsonError(404, "not_found", "This kitchen link isn't active.");
    }
    try {
      await reconcilePendingAnswers(admin, resolved.recipe.id, 3);
    } catch (err) {
      console.error(JSON.stringify({ scope: "kitchen.reconcile", code: String(err).slice(0, 120) }));
    }
    const data = await getKitchenData(admin, resolved.recipe);
    return Response.json(data);
  } catch (err) {
    return handleHttpError(err, "kitchen.get");
  }
}
