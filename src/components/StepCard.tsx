"use client";

import { formatMs, type ClipPlayer } from "./audio/useClipPlayer";
import type { RecipeStepView } from "@/lib/recipes";

export function StepCard({
  step,
  player,
  audioUrl,
}: {
  step: RecipeStepView;
  player: ClipPlayer;
  audioUrl: string;
}) {
  const id = `step-${step.stepIndex}`;
  const isActive = player.activeId === id;
  const clip = { id, src: audioUrl, startMs: step.startMs, endMs: step.endMs };

  return (
    <button
      type="button"
      className={`step-card${isActive ? " is-active" : ""}`}
      aria-label={`Play step ${step.stepIndex}: ${formatMs(step.startMs)} to ${formatMs(step.endMs)}`}
      onClick={() => void player.toggleClip(clip)}
    >
      <span className="step-num" aria-hidden="true">
        {String(step.stepIndex).padStart(2, "0")}
      </span>
      <span style={{ flex: "1 1 auto", minWidth: 0 }}>
        <span
          className="mono"
          style={{
            display: "flex",
            justifyContent: "space-between",
            color: "var(--ink-soft)",
            textTransform: "uppercase",
          }}
        >
          <span>{isActive && player.isPlaying ? "Playing" : `Step ${step.stepIndex}`}</span>
          <span>
            {formatMs(step.startMs)}–{formatMs(step.endMs)}
          </span>
        </span>
        {step.passages.map((p) => (
          <span key={p.chunkIndex} className="step-quote" style={{ display: "block" }}>
            {p.quoteText}
          </span>
        ))}
        {player.errorId === id ? (
          <span role="alert" className="field-error" style={{ display: "block" }}>
            Audio didn’t load. Tap the step to try again.
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        style={{
          flex: "0 0 auto",
          width: 44,
          height: 44,
          borderRadius: 999,
          border: "1px solid var(--line-strong)",
          background: "var(--paper-raised)",
          color: "var(--tomato-deep)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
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
      </span>
    </button>
  );
}
