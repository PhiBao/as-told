"use client";

import { useEffect, useRef, useState } from "react";

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

const MAX_MS = 15 * 60 * 1000;
const MIME_PREFERENCE = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

function pickMime(): string {
  for (const mime of MIME_PREFERENCE) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

function formatTimer(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AudioRecorder({
  onChange,
  onUnsupported,
}: {
  onChange: (recording: RecordingResult | null) => void;
  onUnsupported?: () => void;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<"idle" | "recording" | "stopped" | "error">("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const ok = typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;
    setSupported(ok);
    if (!ok) onUnsupported?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function handleStop() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    recorder.stop();
  }

  async function start() {
    setPhase("idle");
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
        setElapsedMs(durationMs);
        stopTracks();
        const type = mime.split(";")[0] || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(blob));
        setPhase("stopped");
        onChange({ blob, mimeType: type, durationMs });
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      recorder.start(250);
      setPhase("recording");
      timerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(Math.min(elapsed, MAX_MS));
        if (elapsed >= MAX_MS) handleStop();
      }, 250);
    } catch {
      stopTracks();
      setPhase("error");
      onChange(null);
    }
  }

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setElapsedMs(0);
    setPhase("idle");
    onChange(null);
  }

  if (supported === false) {
    return (
      <div className="card" role="alert" style={{ boxShadow: "none" }}>
        <p style={{ margin: 0 }}>
          Recording in the browser isn’t available here. Upload a file instead.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        {phase === "recording" ? (
          <button
            type="button"
            className="btn"
            onClick={handleStop}
            aria-label="Stop recording"
            style={{
              width: 72,
              height: 72,
              borderRadius: "999px",
              background: "var(--ink)",
              color: "var(--paper-raised)",
              padding: 0,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={start}
            disabled={supported === null}
            aria-label="Start recording"
            style={{ width: 72, height: 72, borderRadius: "999px", padding: 0 }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
              <path d="M5 11a7 7 0 0 0 14 0" />
              <path d="M12 18v3" />
            </svg>
          </button>
        )}
        <div>
          <p style={{ margin: 0, fontWeight: 600 }}>
            {phase === "recording" ? "Stop recording" : phase === "stopped" ? "Recorded" : "Start recording"}
          </p>
          <p className="mono" aria-live="polite" style={{ margin: "4px 0 0", color: "var(--ink-soft)" }}>
            {formatTimer(elapsedMs)} / 15:00
          </p>
          <p className="field-help" style={{ marginTop: 4 }}>
            Up to 15 minutes. You can stop early.
          </p>
        </div>
        {phase === "recording" ? (
          <span className="pill pill-honey" aria-hidden="true">
            Recording
          </span>
        ) : null}
      </div>

      {phase === "error" ? (
        <p role="alert" className="field-error">
          We couldn’t reach your microphone. Check browser permissions, or upload a file instead.
        </p>
      ) : null}

      {phase === "stopped" && previewUrl ? (
        <div style={{ marginTop: 16 }}>
          <audio controls src={previewUrl} style={{ width: "100%", maxWidth: 480 }} aria-label="Recording preview" />
          <div style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-text" onClick={reset}>
              Record again
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
