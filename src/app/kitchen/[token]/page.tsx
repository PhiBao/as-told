import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/amplify-admin";
import { getKitchenData, reconcilePendingAnswers, resolveKitchenRecipe } from "@/lib/kitchen";
import { BrandMark } from "@/components/BrandMark";
import { CookKitchen } from "@/components/CookKitchen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cook kitchen",
  robots: { index: false, follow: false },
};

async function renderKitchen(token: string) {
  const admin = createAdminClient();
  const resolved = await resolveKitchenRecipe(admin, token);
  if (!resolved) notFound();
  try {
    await reconcilePendingAnswers(admin, resolved.recipe.id, 3);
  } catch {
    // Pending answers reconcile on the next poll.
  }
  const data = await getKitchenData(admin, resolved.recipe);
  return (
    <>
      <header
        style={{
          borderBottom: "1px solid var(--line)",
          background: "var(--paper-raised)",
        }}
      >
        <div
          className="wrap"
          style={{ height: 56, display: "flex", alignItems: "center" }}
        >
          <a href="/" aria-label="As Told — home" style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "var(--ink)", textDecoration: "none", minHeight: 44 }}>
            <BrandMark size={28} />
            <span className="display" style={{ fontSize: 20, fontWeight: 600 }}>
              As Told
            </span>
          </a>
        </div>
      </header>
      <CookKitchen token={token} isDemo={resolved.isDemo} initialData={data} />
    </>
  );
}

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return renderKitchen(token);
}
