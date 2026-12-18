import type { Metadata } from "next";
import Link from "next/link";
import { requireUserPage } from "@/lib/auth-server";
import { createAdminClient } from "@/lib/amplify-admin";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "My recipes" };

export const dynamic = "force-dynamic";

function statusPill(status: string): { label: string; className: string } {
  switch (status) {
    case "ready":
      return { label: "Ready", className: "pill pill-olive" };
    case "processing":
    case "finalizing":
      return { label: "Preparing", className: "pill pill-honey" };
    case "failed":
      return { label: "Needs another take", className: "pill pill-tomato" };
    default:
      return { label: "Draft", className: "pill" };
  }
}

export default async function RecipesPage() {
  const user = await requireUserPage("/recipes");
  const admin = createAdminClient();
  const { data: recipes } = await admin
    .from("recipes")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const openCounts = new Map<string, number>();
  const rows = recipes ?? [];
  if (rows.length > 0) {
    const { data: openGaps } = await admin
      .from("gap_questions")
      .select("recipe_id")
      .eq("status", "open")
      .in(
        "recipe_id",
        rows.map((r) => r.id),
      );
    for (const g of openGaps ?? []) {
      openCounts.set(g.recipe_id, (openCounts.get(g.recipe_id) ?? 0) + 1);
    }
  }

  return (
    <>
      <SiteHeader signedInEmail={user.email} />
      <main id="content" className="wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <p className="eyebrow">Your kitchen</p>
            <h1 className="display" style={{ fontSize: 44, lineHeight: 1.08, margin: "10px 0 0" }}>
              Recipes you’re keeping.
            </h1>
          </div>
          <Link className="btn btn-primary" href="/create">
            Make yours
          </Link>
        </div>

        {rows.length === 0 ? (
          <div className="card" style={{ maxWidth: 640, margin: "40px auto 0", textAlign: "center" }}>
            <h2 className="display" style={{ fontSize: 28, margin: "0 0 10px" }}>
              No recipes yet.
            </h2>
            <p className="lead" style={{ marginTop: 0 }}>
              Record the dish you always call home about. It takes one recording.
            </p>
            <Link className="btn btn-primary" href="/create">
              Make yours
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 380px), 1fr))",
              gap: 16,
              marginTop: 32,
            }}
          >
            {rows.map((r) => {
              const pill = statusPill(r.status);
              const open = openCounts.get(r.id) ?? 0;
              const isDraft = r.status === "draft";
              return (
                <article key={r.id} className="card" style={{ boxShadow: "none" }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
                    <span className="mono" style={{ color: "var(--ink-soft)", textTransform: "uppercase" }}>
                      {new Date(r.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className={pill.className} style={r.status === "draft" ? { background: "var(--paper-deep)", color: "var(--ink-soft)" } : undefined}>
                      {pill.label}
                    </span>
                  </div>
                  <h2 className="display" style={{ fontSize: 28, lineHeight: 1.15, margin: "12px 0 6px" }}>
                    <Link href={`/r/${r.slug}`} style={{ color: "var(--ink)", textDecoration: "none" }}>
                      {r.title}
                    </Link>
                  </h2>
                  <p style={{ color: "var(--ink-soft)", margin: "0 0 6px" }}>As told by {r.cook_name}</p>
                  {r.status === "ready" && open > 0 ? (
                    <p className="mono" style={{ color: "var(--tomato-deep)", textTransform: "uppercase" }}>
                      {open} open {open === 1 ? "question" : "questions"}
                    </p>
                  ) : null}
                  <p style={{ marginTop: 14 }}>
                    {isDraft ? (
                      <Link className="btn btn-ghost" href="/create">
                        Finish on Create
                      </Link>
                    ) : (
                      <Link className="btn btn-ghost" href={`/r/${r.slug}`}>
                        Open recipe →
                      </Link>
                    )}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter signedIn />
    </>
  );
}
