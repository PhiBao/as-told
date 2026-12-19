import type { ReactNode } from "react";
import Link from "next/link";
import { DEMO_SAMPLE_QUESTIONS, DEMO_VOICE_NOTICE } from "@/lib/demo-config";
import type { ReadyRecipeView } from "@/lib/recipes";
import { RecipeInteractive } from "./RecipeInteractive";

export function RecipeView({
  view,
  showTagline = false,
  cookLinkSlot,
}: {
  view: ReadyRecipeView;
  showTagline?: boolean;
  cookLinkSlot?: ReactNode;
}) {
  const { recipe } = view;
  const minutes = Math.max(1, Math.round(recipe.duration_ms / 60000));

  return (
    <div>
      {recipe.is_demo ? (
        <div
          style={{
            background: "var(--honey-wash)",
            borderBottom: "1px solid var(--line)",
            padding: "12px 0",
            marginBottom: 32,
          }}
        >
          <div
            className="wrap"
            style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}
          >
            <span className="eyebrow">Live demo</span>
            <span>
              Ask {recipe.cook_name} anything. She answers only from her recording — and tells you
              when she didn’t.{" "}
              <Link href="/kitchen/demo">Peek at the cook’s side →</Link>
              {DEMO_VOICE_NOTICE ? (
                <span style={{ display: "block", marginTop: 4, color: "var(--tomato-deep)", fontWeight: 600 }}>
                  {DEMO_VOICE_NOTICE}
                </span>
              ) : null}
            </span>
          </div>
        </div>
      ) : null}

      <div className="wrap" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <p className="eyebrow">
          Recipe · {minutes} min listen · {view.steps.length} steps
        </p>
        <h1
          className="display"
          style={{ fontSize: "var(--text-display)", lineHeight: 0.98, margin: "12px 0 10px" }}
        >
          {recipe.title}
        </h1>
        <p style={{ fontSize: 18, color: "var(--ink-soft)", margin: 0 }}>
          As told by {recipe.cook_name}
        </p>
        {showTagline ? (
          <p className="lead" style={{ maxWidth: "46ch", marginTop: 12 }}>
            The family recipe that answers in her real voice — and tells you when she never said
            it.
          </p>
        ) : null}

        <RecipeInteractive
          view={view}
          sampleQuestions={recipe.is_demo ? DEMO_SAMPLE_QUESTIONS : { answered: null, unanswered: null }}
          cookLinkSlot={cookLinkSlot}
        />
      </div>
    </div>
  );
}
