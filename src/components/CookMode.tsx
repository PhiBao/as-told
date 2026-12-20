"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AskPanel } from "./AskPanel";
import { formatMs, useClipPlayer } from "./audio/useClipPlayer";
import { DEMO_SAMPLE_QUESTIONS } from "@/lib/demo-config";
import type { ReadyRecipeView } from "@/lib/recipes";

export function CookMode({ view }: { view: ReadyRecipeView }) {
  const router = useRouter();
  const player = useClipPlayer();
  const { recipe, steps, audioUrl } = view;
  const [stepIdx, setStepIdx] = useState(0);

  const step = steps[stepIdx]!;
  const clip = audioUrl
    ? { id: `cook-step-${step.stepIndex}`, src: audioUrl, startMs: step.startMs, endMs: step.endMs }
    : null;
  const isActive = clip !== null && player.activeId === clip.id;
  const rangeMs = Math.max(1, step.endMs - step.startMs);
  const posInStep = isActive
    ? Math.min(step.endMs, Math.max(step.startMs, player.positionMs))
    : step.startMs;
  const pct = Math.min(100, ((posInStep - step.startMs) / rangeMs) * 100);
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === steps.length - 1;

  const goPrev = useCallback(() => {
    player.stop();
    setStepIdx((i) => Math.max(0, i - 1));
  }, [player]);

  const goNext = useCallback(() => {
    if (isLast) {
      router.push(`/r/${recipe.slug}`);
      return;
    }
    player.stop();
    setStepIdx((i) => Math.min(steps.length - 1, i + 1));
  }, [isLast, player, recipe.slug, router, steps.length]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (target.closest("button, a")) return;
      if (event.code === "Space") {
        event.preventDefault();
        if (clip) void player.toggleClip(clip);
      } else if (event.key === "ArrowLeft") {
        goPrev();
      } else if (event.key === "ArrowRight") {
        goNext();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clip, goNext, goPrev, player]);

  return (
    <div>
      <h1 className="sr-only">Cook along: {recipe.title}</h1>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <p className="eyebrow" style={{ margin: 0 }}>
          Cook mode · {recipe.title}
        </p>
        <p className="mono" style={{ color: "var(--ink-soft)", margin: 0, textTransform: "uppercase" }}>
          Step {stepIdx + 1} of {steps.length}
        </p>
      </div>

      <article
        className="card"
        style={{ marginTop: 16, padding: "28px 24px" }}
        aria-labelledby="cook-step-heading"
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <h2 id="cook-step-heading" className="eyebrow" style={{ margin: 0 }}>
            Step {String(step.stepIndex).padStart(2, "0")}
          </h2>
          <span className="mono" style={{ color: "var(--ink-soft)" }}>
            {formatMs(step.startMs)}–{formatMs(step.endMs)}
          </span>
        </div>

        <div style={{ marginTop: 16 }}>
          {step.passages.map((p) => (
            <p
              key={p.chunkIndex}
              className="display"
              style={{
                fontSize: "var(--text-cook-quote)",
                lineHeight: 1.22,
                fontWeight: 500,
                margin: "0 0 12px",
              }}
            >
              {p.quoteText}
            </p>
          ))}
        </div>

        {clip ? (
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 20 }}>
            <button
              type="button"
              className="tape-play"
              style={{ width: 64, height: 64 }}
              aria-label={isActive && player.isPlaying ? "Pause this step" : `Hear ${recipe.cook_name} on this step`}
              onClick={() => void player.toggleClip(clip)}
            >
              {isActive && player.isPlaying ? (
                <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
                  <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
                </svg>
              ) : (
                <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
                </svg>
              )}
            </button>
            <div style={{ flex: "1 1 auto", height: 4, background: "var(--paper-deep)", borderRadius: 3, position: "relative" }}>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${pct}%`,
                  background: "var(--tomato)",
                  borderRadius: 3,
                }}
              />
            </div>
            <span className="mono" style={{ color: "var(--ink-soft)" }}>
              {formatMs(posInStep - step.startMs)} / {formatMs(rangeMs)}
            </span>
          </div>
        ) : null}
        {clip && player.errorId === clip.id ? (
          <p role="alert" className="field-error">
            Audio didn’t load.{" "}
            <button type="button" className="btn-text" onClick={() => void player.playClip(clip)} style={{ minHeight: 32 }}>
              Try again
            </button>
          </p>
        ) : null}
      </article>

      <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ minHeight: 56, flex: "1 1 160px" }}
          disabled={isFirst}
          onClick={goPrev}
        >
          ← Previous step
        </button>
        <button
          type="button"
          data-testid="cook-next"
          className="btn btn-primary"
          style={{ minHeight: 56, flex: "1 1 160px" }}
          onClick={goNext}
        >
          {isLast ? "Finish cooking" : "Next step →"}
        </button>
      </div>
      <p className="field-help" style={{ marginTop: 10 }}>
        Tip: Space plays, arrow keys move steps.
      </p>

      <div style={{ marginTop: 32 }}>
        <AskPanel
          slug={recipe.slug}
          cookName={recipe.cook_name}
          isDemo={recipe.is_demo}
          player={player}
          sampleQuestions={recipe.is_demo ? DEMO_SAMPLE_QUESTIONS : { answered: null, unanswered: null }}
        />
      </div>

      <p style={{ marginTop: 24 }}>
        <Link href={`/r/${recipe.slug}`}>Back to the full recipe</Link>
      </p>
    </div>
  );
}
