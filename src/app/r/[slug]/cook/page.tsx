import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/amplify-admin";
import { getCurrentUser } from "@/lib/auth-server";
import { loadReadyView } from "@/lib/recipes";
import { CookMode } from "@/components/CookMode";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Cook along",
};

export default async function CookModePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const admin = createAdminClient();
  const { data: recipe } = await admin.from("recipes").select("*").eq("slug", slug).maybeSingle();

  if (!recipe) notFound();
  const isOwner = !!user && recipe.owner_id === user.id;
  if (!recipe.is_demo && !isOwner) notFound();
  if (recipe.status !== "ready") redirect(`/r/${slug}`);

  const view = await loadReadyView(admin, recipe);
  if (!view.audioUrl || view.steps.length === 0) redirect(`/r/${slug}`);

  return (
    <>
      <SiteHeader signedInEmail={user?.email ?? null} />
      <main id="content" className="wrap" style={{ paddingTop: 40, paddingBottom: 32 }}>
        <div style={{ maxWidth: 920, margin: "0 auto" }}>
          <CookMode view={view} />
        </div>
      </main>
      <SiteFooter signedIn={!!user} />
    </>
  );
}
