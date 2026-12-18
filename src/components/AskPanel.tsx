"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AskResult } from "@/lib/ask";
import { apiFetch, messageForApiError } from "@/lib/client-api";
import type { ClipPlayer } from "./audio/useClipPlayer";
import { AnswerCard } from "./AnswerCard";

type AskState =
  | { phase: "idle" }
  | { phase: "loading"; question: string }
  | { phase: "done"; result: AskResult }
  | { phase: "error"; question: string; message: string };

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AskPanel({
  slug,
  cookName,
  isDemo,
  player,
  sampleQuestions,
}: {
  slug: string;
  cookName: string;
  isDemo: boolean;
  player: ClipPlayer;
  sampleQuestions: { answered: string | null; unanswered: string | null };
}) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<AskState>({ phase: "idle" });
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setVoiceSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  async function submit(rawQuestion: string) {
    const q = rawQuestion.trim();
    if (q.length < 2) {
      setState({ phase: "error", question: q, message: "Ask a short cooking question first." });
      return;
    }
    setState({ phase: "loading", question: q });
    try {
      const result = await apiFetch<AskResult>(`/api/recipes/${slug}/ask`, {
        method: "POST",
        body: JSON.stringify({ question: q }),
      });
      setState({ phase: "done", result });
      if (result.outcome === "answered") {
        // Attempt playback; if the browser blocks it, the card's Play button remains.
        void player
          .playClip({
            id: `answer-${result.passageId}`,
            src: result.audioUrl,
            startMs: result.startMs,
            endMs: result.endMs,
          })
          .catch(() => undefined);
      }
      router.refresh();
    } catch (err) {
      setState({
        phase: "error",
        question: q,
        message: `${messageForApiError(err)} Nothing was saved as a question.`,
      });
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(question);
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError("Voice input isn't available — type instead.");
      return;
    }
    setVoiceError(null);
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setQuestion(transcript);
        void submit(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceError("Voice input isn't available — type instead.");
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setVoiceError("Voice input isn't available — type instead.");
    }
  }

  const loading = state.phase === "loading";

  return (
    <section className="ask-panel" aria-labelledby="ask-heading">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <h2 id="ask-heading" className="display" style={{ fontSize: 30, margin: 0 }}>
          Ask {cookName}
        </h2>
        <span className="pill pill-olive">Her words only</span>
      </div>
      <p style={{ color: "var(--ink-soft)", margin: "10px 0 16px" }}>
        She answers from her recording. If she didn’t say it, she’ll tell you.
      </p>

      <form onSubmit={onSubmit} noValidate>
        <label className="sr-only" htmlFor="ask-question">
          Ask a question
        </label>
        <div style={{ display: "flex", gap: 10, alignItems: "stretch" }}>
          <div style={{ position: "relative", flex: "1 1 auto" }}>
            <input
              id="ask-question"
              type="text"
              value={question}
              maxLength={300}
              placeholder="How much olive oil?"
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
              autoComplete="off"
              style={{
                width: "100%",
                minHeight: 52,
                padding: "12px 52px 12px 14px",
                font: "inherit",
                fontSize: 17,
                color: "var(--ink)",
                background: "var(--paper)",
                border: "1px solid var(--line-strong)",
                borderBottomWidth: 2,
                borderRadius: "var(--radius-md)",
              }}
            />
            {voiceSupported ? (
              <button
                type="button"
                onClick={toggleListening}
                aria-label={listening ? "Stop listening" : "Ask by voice"}
                aria-pressed={listening}
                style={{
                  position: "absolute",
                  right: 6,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 44,
                  height: 44,
                  borderRadius: 999,
                  border: 0,
                  background: listening ? "var(--tomato)" : "transparent",
                  color: listening ? "var(--paper-raised)" : "var(--tomato-deep)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
                  <path d="M5 11a7 7 0 0 0 14 0" />
                  <path d="M12 18v3" />
                </svg>
              </button>
            ) : null}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ minHeight: 52 }}>
            Ask
          </button>
        </div>
        {listening ? (
          <p className="mono" role="status" style={{ color: "var(--tomato-deep)", marginTop: 8, textTransform: "uppercase" }}>
            Listening… tap the mic to stop
          </p>
        ) : null}
        {voiceError ? (
          <p className="field-help" role="alert">
            {voiceError}
          </p>
        ) : null}
      </form>

      {sampleQuestions.answered || sampleQuestions.unanswered ? (
        <div style={{ marginTop: 16 }}>
          <p className="eyebrow" style={{ color: "var(--ink-soft)" }}>
            Try asking
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {[sampleQuestions.answered, sampleQuestions.unanswered]
              .filter((q): q is string => Boolean(q))
              .map((q) => (
                <button
                  key={q}
                  type="button"
                  className="pill"
                  style={{
                    background: "var(--paper)",
                    border: "1px solid var(--line-strong)",
                    color: "var(--ink)",
                    fontFamily: "var(--font-sans)",
                    fontSize: 15,
                    letterSpacing: 0,
                    textTransform: "none",
                    minHeight: 44,
                    cursor: "pointer",
                  }}
                  disabled={loading}
                  onClick={() => {
                    setQuestion(q);
                    void submit(q);
                  }}
                >
                  {q}
                </button>
              ))}
          </div>
        </div>
      ) : null}

      <div style={{ marginTop: 20, minHeight: 120 }} aria-live="polite">
        {state.phase === "idle" ? (
          <p className="field-help" style={{ margin: 0 }}>
            Ask anything about how she makes it.
          </p>
        ) : null}

        {state.phase === "loading" ? (
          <div className="answer-card" role="status">
            <p className="eyebrow" style={{ color: "var(--ink-soft)" }}>
              Listening back…
            </p>
            <div aria-hidden="true" style={{ marginTop: 14, display: "grid", gap: 8 }}>
              <div style={{ height: 14, borderRadius: 4, background: "var(--paper-deep)", width: "92%" }} />
              <div style={{ height: 14, borderRadius: 4, background: "var(--paper-deep)", width: "78%" }} />
              <div style={{ height: 14, borderRadius: 4, background: "var(--paper-deep)", width: "55%" }} />
            </div>
            <span className="sr-only">Checking {cookName}’s recording for an answer…</span>
          </div>
        ) : null}

        {state.phase === "done" ? (
          <AnswerCard result={state.result} player={player} cookName={cookName} isDemo={isDemo} />
        ) : null}

        {state.phase === "error" ? (
          <div className="answer-card" role="alert" style={{ borderColor: "var(--danger)" }}>
            <p className="eyebrow" style={{ color: "var(--danger)" }}>
              Couldn’t check just now
            </p>
            <p style={{ margin: "10px 0 0" }}>{state.message}</p>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 14 }}
              onClick={() => void submit(state.question)}
            >
              Try again
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
