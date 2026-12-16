import Link from "next/link";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

/** Temporary shell preview for T08; replaced by the demo recipe page in T15. */
export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="content" className="wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
        <p className="eyebrow">Sunday sauce · 7 min listen</p>
        <h1 className="display" style={{ fontSize: "var(--text-display)", lineHeight: 0.98, margin: "12px 0 8px" }}>
          Sunday Sauce
        </h1>
        <p className="lead" style={{ maxWidth: "46ch" }}>
          As told by Rosa — the family recipe that answers in her real voice,
          and tells you when she never said it.
        </p>

        <div className="card" style={{ marginTop: 32, maxWidth: 760 }}>
          <p className="eyebrow">Design shell · T08</p>
          <p style={{ marginTop: 8 }}>
            Tokens, fonts, stamp mark, header and footer are live. The recipe
            page, voice tape and ask panel arrive in later build tasks.
          </p>
          <p>
            <Link className="btn btn-primary" href="/create">
              Make yours
            </Link>
          </p>
        </div>

        <div
          className="answer-card is-abstained"
          style={{ marginTop: 24, maxWidth: 560 }}
          role="status"
        >
          <p className="eyebrow" style={{ color: "var(--tomato-deep)" }}>
            Not in her recording
          </p>
          <p
            className="display"
            style={{ fontSize: 28, lineHeight: 1.08, margin: "8px 0 6px" }}
          >
            She never said.
          </p>
          <p style={{ margin: 0 }}>
            We didn’t guess. This question is saved for Rosa — she can answer
            it in her own voice.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
