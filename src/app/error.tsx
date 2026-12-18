"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BrandMark } from "@/components/BrandMark";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(JSON.stringify({ scope: "app.error", digest: error.digest ?? null }));
  }, [error]);

  return (
    <>
      <header style={{ borderBottom: "1px solid var(--line)", background: "var(--paper-raised)" }}>
        <div className="wrap" style={{ height: 56, display: "flex", alignItems: "center" }}>
          <Link href="/" aria-label="As Told — home" style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "var(--ink)", textDecoration: "none", minHeight: 44 }}>
            <BrandMark size={28} />
            <span className="display" style={{ fontSize: 20, fontWeight: 600 }}>
              As Told
            </span>
          </Link>
        </div>
      </header>
      <main id="content" className="wrap" style={{ paddingTop: 64, paddingBottom: 32 }}>
        <div className="card" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
          <p className="eyebrow" style={{ color: "var(--danger)" }}>
            Something spilled
          </p>
          <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
            Something went wrong on our side.
          </h1>
          <p className="lead" style={{ marginTop: 0 }}>
            Your recording and questions are safe. Try again — if it keeps happening, come back in
            a minute.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" onClick={() => reset()}>
              Try again
            </button>
            <Link className="btn btn-ghost" href="/">
              Back to As Told
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
