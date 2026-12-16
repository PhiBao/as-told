import { requireUserPage } from "@/lib/auth-server";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { SignOutButton } from "@/components/SignOutButton";

/** Placeholder protected page; the full list arrives in T18. */
export default async function RecipesPage() {
  const user = await requireUserPage("/recipes");

  return (
    <>
      <SiteHeader signedInEmail={user.email} />
      <main id="content" className="wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
        <p className="eyebrow">Your kitchen</p>
        <h1 className="display" style={{ fontSize: 44, lineHeight: 1.08, margin: "10px 0 8px" }}>
          Recipes you’re keeping.
        </h1>
        <div className="card" style={{ maxWidth: 640, marginTop: 24 }}>
          <p style={{ marginTop: 0 }}>
            Signed in as {user.email || "your account"}. Your recipe list
            arrives in a later build task.
          </p>
          <SignOutButton />
        </div>
      </main>
      <SiteFooter signedIn />
    </>
  );
}
