"use client";

import type { ReactNode } from "react";
import { AskPanel } from "./AskPanel";
import { AudioTape } from "./AudioTape";
import { GapList } from "./GapList";
import { StepCard } from "./StepCard";
import { useClipPlayer } from "./audio/useClipPlayer";
import type { ReadyRecipeView } from "@/lib/recipes";

export function RecipeInteractive({
  view,
  sampleQuestions,
  cookLinkSlot,
}: {
  view: ReadyRecipeView;
  sampleQuestions: { answered: string | null; unanswered: string | null };
  cookLinkSlot?: ReactNode;
}) {
  const player = useClipPlayer();
  const { recipe, steps, audioUrl, gaps } = view;

  return (
    <div>
      {audioUrl ? (
        <div style={{ maxWidth: 760, marginTop: 24 }}>
          <AudioTape
            player={player}
            audioUrl={audioUrl}
            durationMs={recipe.duration_ms}
            steps={steps.map((s) => ({ stepIndex: s.stepIndex, startMs: s.startMs }))}
            cookName={recipe.cook_name}
          />
        </div>
      ) : null}

      <div className="recipe-grid">
        <section aria-labelledby="cook-along-heading">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <h2 id="cook-along-heading" className="display" style={{ fontSize: "var(--text-h2)", margin: 0 }}>
              Cook along
            </h2>
            <a className="btn btn-primary" href={`/r/${recipe.slug}/cook`}>
              Start cook-along →
            </a>
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {audioUrl ? (
              steps.map((step) => (
                <StepCard key={step.stepIndex} step={step} player={player} audioUrl={audioUrl} />
              ))
            ) : (
              <p className="lead">This recipe has no recording to play yet.</p>
            )}
          </div>
        </section>

        <div className="recipe-aside">
          <AskPanel
            slug={recipe.slug}
            cookName={recipe.cook_name}
            isDemo={recipe.is_demo}
            player={player}
            sampleQuestions={sampleQuestions}
          />
          <GapList gaps={gaps} cookName={recipe.cook_name} player={player} />
          {cookLinkSlot}
        </div>
      </div>
    </div>
  );
}
