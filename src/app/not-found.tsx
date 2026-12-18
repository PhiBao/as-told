import Link from "next/link";
import { SiteFooter } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFoundPage() {
  return (
    <>
      <SiteHeader signedInEmail={null} />
      <main id="content" className="wrap" style={{ paddingTop: 64, paddingBottom: 32 }}>
        <div className="card" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
          <p className="eyebrow">Not found</p>
          <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
            This page has gone cold.
          </h1>
          <p className="lead" style={{ marginTop: 0 }}>
            The link may be old or mistyped — kitchen links stop working when a new one is created.
          </p>
          <Link className="btn btn-primary" href="/">
            Back to As Told
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
