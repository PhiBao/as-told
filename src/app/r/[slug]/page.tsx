import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/amplify-admin";
import { getCurrentUser } from "@/lib/auth-server";
import { loadReadyView } from "@/lib/recipes";
import { ProcessingStatus } from "@/components/ProcessingStatus";
import { CookLinkCard } from "@/components/CookLinkCard";
import { RecipeView } from "@/components/RecipeView";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const admin = createAdminClient();
  const { data } = await admin.from("recipes").select("title,is_demo").eq("slug", slug).maybeSingle();
  if (data?.is_demo) {
    return { title: `${data.title} · As Told` };
  }
  return { title: "Recipe · As Told" };
}

export default async function RecipePage({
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

  return (
    <>
      <SiteHeader signedInEmail={user?.email ?? null} />
      <main
        id="content"
        className="wrap"
        style={{ paddingTop: recipe.status === "ready" ? 0 : 48, paddingBottom: 32 }}
      >
        {recipe.status === "ready" ? (
          <RecipeView
            view={await loadReadyView(admin, recipe)}
            cookLinkSlot={
              isOwner && !recipe.is_demo ? (
                <CookLinkCard slug={recipe.slug} cookName={recipe.cook_name} />
              ) : undefined
            }
          />
        ) : isOwner && recipe.status === "draft" ? (
          <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
            <p className="eyebrow">Setting the table</p>
            <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
              This recipe hasn’t been sent yet.
            </h1>
            <p className="lead">
              Finish recording {recipe.cook_name}’s voice to bring this dish to
              life.
            </p>
            <Link className="btn btn-primary" href="/create">
              Finish recording
            </Link>
          </div>
        ) : isOwner ? (
          <ProcessingStatus slug={recipe.slug} cookName={recipe.cook_name} />
        ) : (
          <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
            <p className="eyebrow">Setting the table</p>
            <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
              We’re listening to {recipe.cook_name}.
            </h1>
            <p className="lead">This recipe is still being prepared.</p>
          </div>
        )}
      </main>
      <SiteFooter signedIn={!!user} />
    </>
  );
}
