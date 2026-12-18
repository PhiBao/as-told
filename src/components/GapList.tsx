import type { RecipeGapView } from "@/lib/recipes";

export function GapList({ gaps, cookName }: { gaps: RecipeGapView[]; cookName: string }) {
  if (gaps.length === 0) return null;
  const shown = gaps.slice(0, 5);
  const openCount = gaps.filter((g) => g.status === "open").length;

  return (
    <section aria-labelledby="gaps-heading" style={{ marginTop: 20 }}>
      <h3 id="gaps-heading" className="display" style={{ fontSize: 22, margin: "0 0 4px" }}>
        Questions for {cookName}
      </h3>
      <p className="mono" style={{ color: "var(--ink-soft)", marginTop: 0, textTransform: "uppercase" }}>
        {openCount} open
      </p>
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {shown.map((g) => (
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
            {g.status === "open" ? (
              <span className="pill pill-honey">Open</span>
            ) : (
              <span className="pill pill-olive">Answered</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
