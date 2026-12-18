import type { Metadata } from "next";
import { requireUserPage } from "@/lib/auth-server";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { CreateForm } from "./CreateForm";

export const metadata: Metadata = { title: "Make yours" };

export const dynamic = "force-dynamic";

export default async function CreatePage() {
  await requireUserPage("/create");

  return (
    <>
      <SiteHeader />
      <main id="content" className="wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <p className="eyebrow">New recipe</p>
          <h1 className="display" style={{ fontSize: 48, lineHeight: 1.05, margin: "10px 0 10px" }}>
            Record a recipe in her voice.
          </h1>
          <p className="lead" style={{ marginTop: 0 }}>
            One dish, one take. Ask her to talk it through the way she’d explain
            it to you at the stove — no need to sound polished.
          </p>
          <details style={{ marginBottom: 24 }}>
            <summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 44, display: "inline-flex", alignItems: "center" }}>
              What makes a good recording
            </summary>
            <ul style={{ marginTop: 8, color: "var(--ink-soft)" }}>
              <li>Five to twelve minutes, in English.</li>
              <li>Record alone, somewhere quiet.</li>
              <li>Mention quantities, and what “done” looks and smells like.</li>
            </ul>
          </details>
          <CreateForm />
        </div>
      </main>
      <SiteFooter signedIn />
    </>
  );
}
