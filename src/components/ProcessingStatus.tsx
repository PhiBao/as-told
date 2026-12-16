"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";

type StatusResponse =
  | { status: "ready"; slug: string }
  | { status: "processing"; stage?: "transcribing" | "writing" }
  | { status: "failed"; error: string }
  | { status: "draft"; slug: string };

function errorCopy(code: string): string {
  switch (code) {
    case "empty_speech":
      return "We couldn't make out any speech in that recording. Check the file and try again.";
    case "transcription_failed":
      return "We couldn't listen to that recording. Check the file and try again.";
    case "file_too_large":
      return "That recording is larger than 50 MB. Try a shorter file.";
    case "embedding_failed":
      return "We wrote down her words but couldn't finish preparing the recipe. Try again.";
    default:
      return "We couldn't finish this recording. Try again.";
  }
}

function PhaseRow({ label, state }: { label: string; state: "done" | "active" | "todo" }) {
  return (
    <li style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 44 }}>
      {state === "done" ? (
        <span aria-hidden="true" style={{ color: "var(--olive)", display: "inline-flex" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5 9.5 18 20 6.5" />
          </svg>
        </span>
      ) : state === "active" ? (
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, background: "var(--tomato)", margin: "0 5px" }} />
      ) : (
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, border: "2px solid var(--line-strong)", margin: "0 5px" }} />
      )}
      <span style={{ fontWeight: state === "active" ? 600 : 400, color: state === "todo" ? "var(--ink-soft)" : "var(--ink)" }}>
        {label}
      </span>
      <span className="sr-only">{state === "done" ? "done" : state === "active" ? "in progress" : "not started"}</span>
    </li>
  );
}

export function ProcessingStatus({ slug, cookName }: { slug: string; cookName: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<"transcribing" | "writing">("transcribing");
  const [failed, setFailed] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const refreshedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;

    async function poll() {
      try {
        const data = await apiFetch<StatusResponse>(`/api/recipes/${slug}/status`);
        if (cancelled) return;
        if (data.status === "ready") {
          if (!refreshedRef.current) {
            refreshedRef.current = true;
            router.refresh();
          }
          return;
        }
        if (data.status === "failed") {
          setFailed(data.error);
          if (!cancelled) timer = window.setTimeout(poll, 2500);
          return;
        }
        if (data.status === "processing") {
          setStage(data.stage === "writing" ? "writing" : "transcribing");
          setFailed(null);
        }
      } catch {
        // Keep polling; transient failures surface on the next tick.
      }
      if (!cancelled) timer = window.setTimeout(poll, 2500);
    }

    void poll();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [slug, router]);

  async function retry() {
    setRetrying(true);
    setFailed(null);
    try {
      await apiFetch(`/api/recipes/${slug}/process`, { method: "POST", body: "{}" });
      refreshedRef.current = false;
      // The poll effect only runs on mount/slug change; nudge a refresh cycle.
      router.refresh();
    } catch (err) {
      setFailed("processing_failed");
      setRetrying(false);
      void err;
    }
    setRetrying(false);
  }

  if (failed) {
    return (
      <div className="card" style={{ maxWidth: 640, margin: "0 auto" }}>
        <p className="eyebrow">Setting the table</p>
        <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
          We couldn’t finish this recording.
        </h1>
        <p className="lead">{errorCopy(failed)}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
          <button type="button" className="btn btn-primary" onClick={retry} disabled={retrying}>
            {retrying ? "Trying again…" : "Try again"}
          </button>
          <Link className="btn btn-ghost" href="/recipes">
            Back to my recipes
          </Link>
        </div>
      </div>
    );
  }

  const writing = stage === "writing";

  return (
    <div className="card" style={{ maxWidth: 640, margin: "0 auto" }} aria-live="polite">
      <p className="eyebrow">Setting the table</p>
      <h1 className="display" style={{ fontSize: 36, lineHeight: 1.1, margin: "10px 0 10px" }}>
        {writing ? "Writing down her words." : `We're listening to ${cookName}.`}
      </h1>
      <p className="lead" style={{ marginTop: 0 }}>
        {writing
          ? "Her words are becoming steps you can cook along to."
          : "This usually takes less than a minute for a short recording."}
      </p>
      <ul style={{ listStyle: "none", padding: 0, margin: "20px 0 0" }}>
        <PhaseRow label="Uploading her voice" state="done" />
        <PhaseRow label="Listening to the recording" state={writing ? "done" : "active"} />
        <PhaseRow label="Writing down her words" state={writing ? "active" : "todo"} />
      </ul>
      <p className="mono" style={{ color: "var(--ink-soft)", marginTop: 16 }}>
        {writing ? "Writing down her words…" : "Listening back…"}
      </p>
      {retrying ? <p className="field-help">Trying again…</p> : null}
    </div>
  );
}
