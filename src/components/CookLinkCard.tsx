"use client";

import { useRef, useState } from "react";
import { apiFetch, messageForApiError } from "@/lib/client-api";

export function CookLinkCard({ slug, cookName }: { slug: string; cookName: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function create() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await apiFetch<{ url: string }>(`/api/recipes/${slug}/invite`, {
        method: "POST",
        body: "{}",
      });
      setUrl(res.url);
    } catch (err) {
      setError(messageForApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      inputRef.current?.select();
      setCopied(false);
    }
  }

  return (
    <section id="cook-link" className="card" style={{ marginTop: 20, boxShadow: "none" }} aria-labelledby="cook-link-heading">
      <p className="eyebrow">For {cookName}</p>
      <h3 id="cook-link-heading" className="display" style={{ fontSize: 22, margin: "8px 0 8px" }}>
        Her kitchen link
      </h3>
      <p style={{ marginTop: 0, color: "var(--ink-soft)" }}>
        {cookName} opens this on her phone to hear your questions and answer in her own voice.
      </p>
      {url ? (
        <div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              ref={inputRef}
              readOnly
              value={url}
              aria-label="Cook kitchen link"
              style={{
                flex: "1 1 240px",
                minHeight: 48,
                padding: "10px 12px",
                font: "inherit",
                fontSize: 13,
                color: "var(--ink)",
                background: "var(--paper)",
                border: "1px solid var(--line-strong)",
                borderRadius: "var(--radius-md)",
              }}
            />
            <button type="button" className="btn btn-ghost" onClick={() => void copy()}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
          <p className="field-help">
            Anyone with this link can add answers. Creating a new one replaces the old link.
          </p>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => void create()} disabled={busy}>
          {busy ? "Making the link…" : "Create cook link"}
        </button>
      )}
      {error ? (
        <p role="alert" className="field-error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
