import { createAdminClient } from "@/lib/amplify-admin";
import { loadReadyView } from "@/lib/recipes";
import { RecipeView } from "@/components/RecipeView";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const admin = createAdminClient();
  const { data: demo } = await admin
    .from("recipes")
    .select("*")
    .eq("is_demo", true)
    .eq("status", "ready")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (
    <>
      <SiteHeader />
      <main id="content" style={{ paddingTop: demo ? 0 : 48, paddingBottom: 32 }}>
        {demo ? (
          <div className="wrap">
            <RecipeView view={await loadReadyView(admin, demo)} showTagline />
          </div>
        ) : (
          <div className="wrap">
            <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
              <p className="eyebrow">As Told</p>
              <h1 className="display" style={{ fontSize: 40, lineHeight: 1.08, margin: "10px 0 10px" }}>
                Her recipe. Her voice.
              </h1>
              <p className="lead" style={{ marginTop: 0 }}>
                The live demo recipe hasn’t been set up yet. Check back soon — or make yours below.
              </p>
              <p>
                <a className="btn btn-primary" href="/create">
                  Make yours
                </a>
              </p>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
