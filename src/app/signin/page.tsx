import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-server";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/recipes");
  const { next } = await searchParams;

  return (
    <>
      <SiteHeader />
      <main id="content" className="wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
        <div className="card" style={{ maxWidth: 440, margin: "0 auto" }}>
          <p className="eyebrow">Your kitchen</p>
          <h1 className="display" style={{ fontSize: 40, lineHeight: 1.08, margin: "10px 0 8px" }}>
            Make yours.
          </h1>
          <p className="lead" style={{ marginTop: 0 }}>
            Keep your family’s recipes in her voice — and give her a link to
            answer what she never said.
          </p>
          <SignInForm next={next ?? null} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
