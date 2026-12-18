"use client";

import { formatMs, type ClipPlayer } from "./audio/useClipPlayer";

export interface TapeStep {
  stepIndex: number;
  startMs: number;
}

function PlayIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
    </svg>
  );
}

export function AudioTape({
  player,
  audioUrl,
  durationMs,
  steps,
  cookName,
}: {
  player: ClipPlayer;
  audioUrl: string;
  durationMs: number;
  steps: TapeStep[];
  cookName: string;
}) {
  const clip = { id: "tape", src: audioUrl, startMs: 0, endMs: Math.max(durationMs, 1) };
  const isTapeActive = player.activeId === "tape";
  const position = isTapeActive ? player.positionMs : 0;
  const pct = durationMs > 0 ? Math.min(100, (position / durationMs) * 100) : 0;

  return (
    <div>
      <div className="voice-tape" role="group" aria-label={`Listen to ${cookName}`}>
        <button
          type="button"
          className="tape-play"
          aria-label={isTapeActive && player.isPlaying ? "Pause recording" : `Play ${cookName}'s recording`}
          onClick={() => void player.toggleClip(clip)}
        >
          {isTapeActive && player.isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <span className="tape-time" aria-hidden="true">
          {formatMs(position)}
        </span>
        <div className="tape-track">
          <div className="tape-rule" />
          <div className="tape-fill" style={{ width: `${pct}%` }} />
          {isTapeActive ? (
            <div className="tape-marker" style={{ left: `${pct}%` }} aria-hidden="true" />
          ) : null}
          {steps.map((s) => (
            <button
              key={s.stepIndex}
              type="button"
              className="tape-tick"
              style={{ left: `${durationMs > 0 ? (s.startMs / durationMs) * 100 : 0}%` }}
              aria-label={`Play from step ${s.stepIndex} at ${formatMs(s.startMs)}`}
              onClick={() =>
                void player.playClip({
                  id: "tape",
                  src: audioUrl,
                  startMs: s.startMs,
                  endMs: Math.max(durationMs, 1),
                })
              }
            />
          ))}
        </div>
        <span className="tape-time" aria-hidden="true">
          {formatMs(durationMs)}
        </span>
      </div>
      {player.errorId === "tape" ? (
        <p role="alert" className="field-error">
          Audio didn’t load.{" "}
          <button type="button" className="btn-text" onClick={() => void player.playClip(clip)} style={{ minHeight: 32 }}>
            Try again
          </button>
        </p>
      ) : null}
      <div
        className="mono"
        style={{
          display: "flex",
          justifyContent: "space-between",
          color: "var(--ink-soft)",
          marginTop: 8,
          textTransform: "uppercase",
        }}
      >
        <span>Tap a step to hear {cookName}</span>
        <span>
          {steps.length} {steps.length === 1 ? "step" : "steps"} · {formatMs(durationMs)}
        </span>
      </div>
    </div>
  );
}
