"use client";

import Link from "next/link";
import { formatMs, type ClipPlayer } from "./audio/useClipPlayer";
import type { AskResult } from "@/lib/ask";

type Result = Exclude<AskResult, never>;

export function AnswerCard({
  result,
  player,
  cookName,
  isDemo,
}: {
  result: Result;
  player: ClipPlayer;
  cookName: string;
  isDemo: boolean;
}) {
  if (result.outcome === "abstained") {
    return (
      <div className="answer-card is-abstained" role="status">
        <p className="eyebrow" style={{ color: "var(--tomato-deep)" }}>
          Not in her recording
        </p>
        <p className="display" style={{ fontSize: 28, lineHeight: 1.08, margin: "10px 0 8px" }}>
          She never said.
        </p>
        <p style={{ margin: 0 }}>
          We didn’t guess. This question is saved for {cookName} — she can answer it in her own
          voice.
        </p>
        <p
          className="display"
          style={{ fontSize: 20, fontStyle: "italic", fontWeight: 500, margin: "12px 0" }}
        >
          “{result.gap.questionText}”
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {isDemo ? (
            <Link className="btn btn-ghost" href="/kitchen/demo">
              See what {cookName} sees →
            </Link>
          ) : (
            <a className="btn btn-ghost" href="#cook-link">
              Open {cookName}’s kitchen link
            </a>
          )}
          <span className="mono" style={{ color: "var(--tomato-deep)", textTransform: "uppercase" }}>
            1 open question
          </span>
        </div>
      </div>
    );
  }

  const clip = {
    id: `answer-${result.passageId}`,
    src: result.audioUrl,
    startMs: result.startMs,
    endMs: result.endMs,
  };
  const isActive = player.activeId === clip.id;
  const rangeMs = Math.max(1, result.endMs - result.startMs);
  const pos = isActive ? Math.min(result.endMs, Math.max(result.startMs, player.positionMs)) : result.startMs;
  const pct = Math.min(100, ((pos - result.startMs) / rangeMs) * 100);
  const isGapAnswer = result.matchType === "gap_exact" || result.matchType === "gap_answer";

  return (
    <div className="answer-card is-answered" role="status">
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="eyebrow">She said</span>
        {isGapAnswer ? <span className="pill pill-olive">Answered later · in her voice</span> : null}
        <span className="mono" style={{ color: "var(--ink-soft)", marginLeft: "auto" }}>
          {formatMs(result.startMs)}–{formatMs(result.endMs)}
        </span>
      </div>

      {result.quote ? (
        <p className="answer-quote">“{result.quote}”</p>
      ) : (
        <p className="answer-quote" style={{ fontStyle: "italic" }}>
          Recorded answer from {cookName}
        </p>
      )}
      {result.promptQuestion ? (
        <p className="field-help" style={{ marginTop: 0 }}>
          You asked: “{result.promptQuestion}”
        </p>
      ) : null}
      {isGapAnswer && !result.quote ? (
        <p className="field-help">Transcript is still being written — you can listen now.</p>
      ) : null}

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
        <button
          type="button"
          className="tape-play"
          style={{ width: 44, height: 44 }}
          aria-label={isActive && player.isPlaying ? "Pause her voice" : "Play her voice"}
          onClick={() => void player.toggleClip(clip)}
        >
          {isActive && player.isPlaying ? (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
              <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
            </svg>
          )}
        </button>
        <div style={{ flex: "1 1 auto", height: 3, background: "var(--paper-deep)", borderRadius: 2, position: "relative" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct}%`, background: "var(--tomato)", borderRadius: 2 }} />
        </div>
        <span className="mono" style={{ color: "var(--ink-soft)" }}>
          {formatMs(pos - result.startMs)} / {formatMs(rangeMs)}
        </span>
        <button type="button" className="btn-text" onClick={() => void player.toggleClip(clip)} style={{ minHeight: 44 }}>
          {isActive && player.isPlaying ? "Pause" : "Play her voice"}
        </button>
      </div>
      {player.errorId === clip.id ? (
        <p role="alert" className="field-error">
          Audio didn’t load.{" "}
          <button type="button" className="btn-text" onClick={() => void player.playClip(clip)} style={{ minHeight: 32 }}>
            Try again
          </button>
        </p>
      ) : null}
    </div>
  );
}
