"use client";

import { formatMs, type ClipPlayer } from "./audio/useClipPlayer";
import type { RecipeGapView } from "@/lib/recipes";

function PlayGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
    </svg>
  );
}

export function GapList({
  gaps,
  cookName,
  player,
}: {
  gaps: RecipeGapView[];
  cookName: string;
  player?: ClipPlayer | null;
}) {
  if (gaps.length === 0) return null;
  const answered = gaps.filter((g) => g.status === "answered");
  const open = gaps.filter((g) => g.status === "open");
  const shownOpen = open.slice(0, 5);

  return (
    <div style={{ marginTop: 20 }}>
      {answered.length > 0 ? (
        <section aria-labelledby="answered-later-heading">
          <h3 id="answered-later-heading" className="display" style={{ fontSize: 22, margin: "0 0 4px" }}>
            Answered later · in her voice
          </h3>
          <p className="field-help" style={{ marginTop: 0 }}>
            Questions {cookName} never answered in the recording — then answered by voice.
          </p>
          <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
            {answered.map((g) => {
              const clipId = `gap-${g.id}`;
              const isActive = player?.activeId === clipId;
              return (
                <article
                  key={g.id}
                  className="card"
                  style={{ boxShadow: "none", padding: 16, borderLeft: "4px solid var(--olive)" }}
                >
                  <p style={{ margin: "0 0 6px", color: "var(--ink-soft)", fontSize: 15 }}>
                    “{g.questionText}”
                  </p>
                  {g.quoteText ? (
                    <p className="display" style={{ fontSize: 19, lineHeight: 1.35, margin: "0 0 10px" }}>
                      “{g.quoteText}”
                    </p>
                  ) : (
                    <p className="display" style={{ fontSize: 19, fontStyle: "italic", margin: "0 0 10px" }}>
                      Recorded answer
                    </p>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    {g.audioUrl && player ? (
                      <button
                        type="button"
                        className="tape-play"
                        style={{ width: 44, height: 44 }}
                        aria-label={
                          isActive && player.isPlaying
                            ? `Pause answer to: ${g.questionText}`
                            : `Play ${cookName}'s answer to: ${g.questionText}`
                        }
                        onClick={() =>
                          void player.toggleClip({
                            id: clipId,
                            src: g.audioUrl!,
                            startMs: g.startMs ?? 0,
                            endMs: Math.max(g.endMs ?? 0, 1),
                          })
                        }
                      >
                        <PlayGlyph playing={Boolean(isActive && player.isPlaying)} />
                      </button>
                    ) : null}
                    <span className="pill pill-olive">Answered in her voice</span>
                    {g.startMs !== null && g.endMs !== null ? (
                      <span className="mono" style={{ color: "var(--ink-soft)" }}>
                        {formatMs(g.startMs)}–{formatMs(g.endMs)}
                      </span>
                    ) : null}
                  </div>
                  {player && player.errorId === clipId ? (
                    <p role="alert" className="field-error">
                      Audio didn’t load. Tap play to try again.
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {shownOpen.length > 0 ? (
        <section aria-labelledby="gaps-heading" style={{ marginTop: answered.length > 0 ? 24 : 0 }}>
          <h3 id="gaps-heading" className="display" style={{ fontSize: 22, margin: "0 0 4px" }}>
            Questions for {cookName}
          </h3>
          <p className="mono" style={{ color: "var(--ink-soft)", marginTop: 0, textTransform: "uppercase" }}>
            {open.length} open — saved, never guessed
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {shownOpen.map((g) => (
              <li
                key={g.id}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 10,
                  padding: "10px 0",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <span style={{ flex: "1 1 auto", fontSize: 15 }}>{g.questionText}</span>
                <span className="pill pill-honey">Open</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
