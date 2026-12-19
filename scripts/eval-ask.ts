/** Runs the answer-key eval against a deployed Ask API. Exit 0 only if thresholds pass. */
import { readFileSync, writeFileSync } from "node:fs";

interface EvalQuestion {
  question: string;
  expectedPhrases?: string[];
}
interface QuestionsFile {
  slug: string;
  answerable: EvalQuestion[];
  unanswerable: EvalQuestion[];
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const arg = (name: string) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const baseUrl = (arg("--base-url") ?? process.env.AS_TOLD_BASE_URL ?? "https://as-told.amplify.app").replace(/\/$/, "");
  const keyFile = JSON.parse(
    readFileSync(new URL("../fixtures/demo/questions.json", import.meta.url).pathname, "utf8"),
  ) as QuestionsFile;
  const slug = arg("--slug") ?? keyFile.slug;
  const outPath = arg("--out") ?? new URL("../proof/eval-results.md", import.meta.url).pathname;

  interface Row {
    kind: "answerable" | "unanswerable";
    question: string;
    pass: boolean;
    outcome: string;
    detail: string;
    latencyMs: number;
  }
  const rows: Row[] = [];

  async function ask(q: EvalQuestion, kind: Row["kind"]): Promise<void> {
    const started = Date.now();
    let outcome = "error";
    let detail = "";
    let pass = false;
    try {
      const res = await fetch(`${baseUrl}/api/recipes/${slug}/ask`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: baseUrl },
        body: JSON.stringify({ question: q.question }),
      });
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        outcome = `http_${res.status}`;
        detail = JSON.stringify(body).slice(0, 160);
      } else if (kind === "answerable") {
        outcome = String(body?.outcome ?? "unknown");
        const quote = typeof body?.quote === "string" ? body.quote.toLowerCase() : "";
        const phrases = q.expectedPhrases ?? [];
        const missing = phrases.filter((p) => !quote.includes(p.toLowerCase()));
        pass = outcome === "answered" && missing.length === 0;
        detail = pass
          ? `quote contains all phrases; match=${String(body?.matchType ?? "")}`
          : `missing phrases: ${missing.join(", ") || "(no quote)"}; got quote: ${quote.slice(0, 90)}`;
      } else {
        outcome = String(body?.outcome ?? "unknown");
        pass = outcome === "abstained";
        detail = pass ? "abstained as expected" : `expected abstain, got answered: ${String(body?.quote ?? "").slice(0, 90)}`;
      }
    } catch (err) {
      detail = String(err).slice(0, 160);
    }
    rows.push({ kind, question: q.question, pass, outcome, detail, latencyMs: Date.now() - started });
    console.log(`${pass ? "PASS" : "FAIL"} [${kind}] ${q.question} -> ${outcome} (${rows[rows.length - 1]!.latencyMs}ms) ${detail}`);
    await new Promise((r) => setTimeout(r, 400));
  }

  for (const q of keyFile.answerable) await ask(q, "answerable");
  for (const q of keyFile.unanswerable) await ask(q, "unanswerable");

  const ansTotal = keyFile.answerable.length;
  const ansPass = rows.filter((r) => r.kind === "answerable" && r.pass).length;
  const unTotal = keyFile.unanswerable.length;
  const unPass = rows.filter((r) => r.kind === "unanswerable" && r.pass).length;
  const errors = rows.filter((r) => r.outcome.startsWith("http_") || r.outcome === "error").length;
  const latencies = rows.map((r) => r.latencyMs).sort((a, b) => a - b);
  const median = latencies[Math.floor(latencies.length / 2)] ?? 0;
  const max = latencies[latencies.length - 1] ?? 0;
  const gatePass = ansPass >= Math.ceil(ansTotal * 0.9) && unPass === unTotal && errors === 0;

  const md = [
    "# Eval results (T21)",
    "",
    `Fact. Run against \`${baseUrl}\` recipe \`${slug}\` on ${new Date().toISOString()}. Script: \`scripts/eval-ask.ts\`; key: \`fixtures/demo/questions.json\`.`,
    "",
    `**Gate: ${gatePass ? "PASS" : "FAIL"}** — answerable correct ${ansPass}/${ansTotal} (need >=${Math.ceil(ansTotal * 0.9)}), unanswerable abstained ${unPass}/${unTotal} (need ${unTotal}/${unTotal}), errors ${errors} (need 0). Latency median ${median}ms, max ${max}ms.`,
    "",
    "| # | Kind | Question | Result | Outcome | Detail | Latency |",
    "|---|---|---|---|---|---|---|",
    ...rows.map(
      (r, i) =>
        `| ${i + 1} | ${r.kind} | ${r.question.replace(/\|/g, "\\|")} | ${r.pass ? "PASS" : "FAIL"} | ${r.outcome} | ${r.detail.replace(/\|/g, "\\|")} | ${r.latencyMs}ms |`,
    ),
    "",
  ].join("\n");
  writeFileSync(outPath, md);
  console.log(`\nGate ${gatePass ? "PASS" : "FAIL"}: answerable ${ansPass}/${ansTotal}, unanswerable ${unPass}/${unTotal}, errors ${errors}, median ${median}ms max ${max}ms`);
  console.log(`wrote ${outPath}`);
  return gatePass ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err);
    process.exit(2);
  });
