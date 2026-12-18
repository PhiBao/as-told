"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { apiFetch, messageForApiError } from "@/lib/client-api";
import type { KitchenData } from "@/lib/kitchen";

const MAX_MS = 60_000;
const MIME_PREFERENCE = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

function pickMime(): string {
  for (const mime of MIME_PREFERENCE) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

function formatTimer(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

type RecorderState =
  | { phase: "idle" }
  | { phase: "recording"; elapsedMs: number }
  | { phase: "review"; blob: Blob; mimeType: string; durationMs: number; previewUrl: string }
  | { phase: "error"; message: string };

function AnswerRecorder({
  questionId,
  token,
  onAnswered,
}: {
  questionId: string;
  token: string;
  onAnswered: () => void;
}) {
  const [state, setState] = useState<RecorderState>({ phase: "idle" });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTracks();
      if (state.phase === "review") URL.revokeObjectURL(state.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    setSendError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mime = pickMime();
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const durationMs = Math.min(Date.now() - startedAtRef.current, MAX_MS);
        stopTracks();
        const type = mime.split(";")[0] || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        setState({ phase: "review", blob, mimeType: type, durationMs, previewUrl: URL.createObjectURL(blob) });
      };
      startedAtRef.current = Date.now();
      recorder.start(250);
      setState({ phase: "recording", elapsedMs: 0 });
      timerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        setState({ phase: "recording", elapsedMs: Math.min(elapsed, MAX_MS) });
        if (elapsed >= MAX_MS) recorderRef.current?.stop();
      }, 250);
    } catch {
      stopTracks();
      setState({
        phase: "error",
        message: "Allow microphone access in your browser, then try again.",
      });
    }
  }

  function reRecord() {
    if (state.phase === "review") URL.revokeObjectURL(state.previewUrl);
    setSendError(null);
    setState({ phase: "idle" });
  }

  async function send() {
    if (state.phase !== "review") return;
    setSending(true);
    setSendError(null);
    try {
      const start = await apiFetch<{ uploadUrl: string; audioKey: string; headers: Record<string, string> }>(
        `/api/kitchen/${token}/answers`,
        {
          method: "POST",
          body: JSON.stringify({ questionId, mimeType: state.mimeType, durationMs: state.durationMs }),
        },
      );
      const putRes = await fetch(start.uploadUrl, {
        method: "PUT",
        headers: start.headers,
        body: state.blob,
      });
      if (!putRes.ok) throw new Error("upload_failed");
      await apiFetch(`/api/kitchen/${token}/answers/complete`, {
        method: "POST",
        body: JSON.stringify({ questionId, audioKey: start.audioKey, durationMs: state.durationMs }),
      });
      URL.revokeObjectURL(state.previewUrl);
      onAnswered();
    } catch (err) {
      setSendError(
        err instanceof Error && err.message === "upload_failed"
          ? "That upload didn't finish. Check your connection and send again — your recording is still here."
          : messageForApiError(err),
      );
    } finally {
      setSending(false);
    }
  }

  if (state.phase === "error") {
    return (
      <div>
        <p role="alert" style={{ color: "var(--danger)", fontWeight: 500 }}>
          {state.message}
        </p>
        <button type="button" className="btn btn-ghost" onClick={() => setState({ phase: "idle" })}>
          Try again
        </button>
      </div>
    );
  }

  if (state.phase === "review") {
    return (
      <div>
        <audio controls src={state.previewUrl} style={{ width: "100%" }} aria-label="Your recorded answer preview" />
        {sendError ? (
          <p role="alert" className="field-error">
            {sendError}
          </p>
        ) : null}
        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={() => void send()} disabled={sending}>
            {sending ? "Adding it to the recipe…" : "Send answer"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={reRecord} disabled={sending}>
            Re-record
          </button>
        </div>
      </div>
    );
  }

  const recording = state.phase === "recording";
  return (
    <div>
      {recording ? (
        <p className="mono" role="status" style={{ color: "var(--tomato-deep)", textTransform: "uppercase" }}>
          <span aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, borderRadius: 999, background: "var(--tomato)", marginRight: 8 }} />
          Recording {formatTimer(state.elapsedMs)} / 01:00
        </p>
      ) : null}
      <button
        type="button"
        className={recording ? "btn" : "btn btn-primary"}
        style={{
          width: "100%",
          minHeight: 56,
          ...(recording ? { background: "var(--ink)", color: "var(--paper-raised)" } : {}),
        }}
        onClick={() => (recording ? recorderRef.current?.stop() : void start())}
      >
        {recording ? "Stop & review" : "Record answer"}
      </button>
      {!recording ? (
        <p className="field-help">A few seconds is plenty — just say what you’d tell them at the stove.</p>
      ) : null}
    </div>
  );
}

export function CookKitchen({
  token,
  isDemo,
  initialData,
}: {
  token: string;
  isDemo: boolean;
  initialData: KitchenData;
}) {
  const [data, setData] = useState<KitchenData>(initialData);
  const [notice, setNotice] = useState<string | null>(null);
  const { recipe, openQuestions, answeredQuestions } = data;
  const hasPending = answeredQuestions.some((q) => q.transcriptStatus === "pending");

  const refresh = useCallback(async () => {
    try {
      const fresh = await apiFetch<KitchenData>(`/api/kitchen/${token}`, { cache: "no-store" });
      setData(fresh);
    } catch {
      // Keep showing current data; next poll retries.
    }
  }, [token]);

  useEffect(() => {
    if (!hasPending) return;
    const id = window.setInterval(() => void refresh(), 3000);
    return () => window.clearInterval(id);
  }, [hasPending, refresh]);

  const { cookName, title } = recipe;

  return (
    <main id="content" className="wrap" style={{ paddingTop: 40, paddingBottom: 32 }}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        {isDemo ? (
          <div
            role="note"
            style={{
              background: "var(--honey-wash)",
              border: "1px solid var(--honey)",
              borderRadius: "var(--radius-md)",
              padding: "12px 16px",
              marginBottom: 24,
            }}
          >
            <span className="eyebrow">Demo kitchen</span>
            <p style={{ margin: "8px 0 0" }}>
              This is {cookName}’s side of the live demo. Anyone with this page can record an
              answer. In a private recipe, only {cookName}’s link opens this.
            </p>
          </div>
        ) : null}

        <p className="eyebrow">{cookName}’s kitchen</p>
        <h1 className="display" style={{ fontSize: 44, lineHeight: 1.08, margin: "10px 0 10px" }}>
          Questions from the table.
        </h1>
        <p className="lead" style={{ marginTop: 0 }}>
          Answer in your own voice. A few seconds is plenty — just say what you’d tell them at the
          stove.
        </p>
        <p style={{ color: "var(--ink-soft)" }}>
          For:{" "}
          {isDemo ? (
            <Link href={`/r/${recipe.slug}`}>{title}</Link>
          ) : (
            <span style={{ fontWeight: 600, color: "var(--ink)" }}>{title}</span>
          )}
        </p>

        <div aria-live="polite">
          {notice ? (
            <p
              role="status"
              style={{
                background: "var(--olive-wash)",
                border: "1px solid var(--olive)",
                borderRadius: "var(--radius-md)",
                padding: "12px 16px",
                fontWeight: 500,
              }}
            >
              {notice}
            </p>
          ) : null}
        </div>

        <section aria-labelledby="waiting-heading" style={{ marginTop: 32 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <h2 id="waiting-heading" className="display" style={{ fontSize: 28, margin: 0 }}>
              Waiting for you
            </h2>
            <span className="pill pill-honey">{openQuestions.length} open</span>
          </div>

          {openQuestions.length === 0 ? (
            <div className="card" style={{ marginTop: 16, textAlign: "center" }}>
              <h3 className="display" style={{ fontSize: 24, margin: "0 0 8px" }}>
                Nothing waiting right now.
              </h3>
              <p style={{ margin: 0, color: "var(--ink-soft)" }}>
                {isDemo
                  ? `On the recipe page, ask something ${cookName} didn’t say — then come back here to answer it. When someone asks something ${cookName} never said, it will show up here.`
                  : `When someone asks something ${cookName} never said, it will show up here — and she can answer it in her own voice.`}
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
              {openQuestions.map((q) => (
                <article
                  key={q.id}
                  className="card"
                  style={{ borderLeft: "4px solid var(--honey)", boxShadow: "none" }}
                >
                  <p
                    className="display"
                    style={{ fontSize: 24, lineHeight: 1.3, fontWeight: 500, margin: "0 0 8px" }}
                  >
                    “{q.questionText}”
                  </p>
                  <p className="mono" style={{ color: "var(--ink-soft)", marginTop: 0 }}>
                    Asked {formatWhen(q.createdAt)}
                  </p>
                  <AnswerRecorder
                    questionId={q.id}
                    token={token}
                    onAnswered={() => {
                      setNotice("Answered in your voice — it’s part of the recipe now.");
                      void refresh();
                    }}
                  />
                </article>
              ))}
            </div>
          )}
        </section>

        {answeredQuestions.length > 0 ? (
          <section aria-labelledby="answered-heading" style={{ marginTop: 40 }}>
            <h2 id="answered-heading" className="display" style={{ fontSize: 26, margin: "0 0 4px" }}>
              Already answered
            </h2>
            <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
              {answeredQuestions.map((q) => (
                <article key={q.id} className="card" style={{ boxShadow: "none", padding: 20 }}>
                  <p style={{ margin: "0 0 6px", color: "var(--ink-soft)", fontSize: 15 }}>
                    You answered: “{q.questionText}”
                  </p>
                  {q.transcriptStatus === "ready" && q.quoteText ? (
                    <p className="display" style={{ fontSize: 20, lineHeight: 1.35, margin: "0 0 10px" }}>
                      “{q.quoteText}”
                    </p>
                  ) : q.transcriptStatus === "pending" ? (
                    <p className="display" style={{ fontSize: 20, fontStyle: "italic", margin: "0 0 10px" }}>
                      Recorded answer
                    </p>
                  ) : (
                    <p style={{ margin: "0 0 10px", color: "var(--ink-soft)" }}>
                      We couldn’t write down this answer, but your recording is still playable.
                    </p>
                  )}
                  {q.audioUrl ? (
                    <audio controls preload="metadata" src={q.audioUrl} style={{ width: "100%" }} aria-label="Your recorded answer" />
                  ) : null}
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
                    <span className="pill pill-olive">Answered</span>
                    {q.transcriptStatus === "pending" ? (
                      <span className="mono" style={{ color: "var(--ink-soft)", textTransform: "uppercase" }}>
                        Transcript is being written…
                      </span>
                    ) : null}
                    {q.answeredAt ? (
                      <span className="mono" style={{ color: "var(--ink-soft)" }}>
                        {formatWhen(q.answeredAt)}
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <footer style={{ marginTop: 40 }}>
          <p className="field-help">
            {isDemo
              ? "This is a public demo page."
              : `Only people with this link can see these questions. Your answers are added to ${title} for the family recipe.`}
          </p>
          <p>
            <Link href="/">Back to As Told home</Link>
          </p>
        </footer>
      </div>
    </main>
  );
}
