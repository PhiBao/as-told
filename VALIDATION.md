# VALIDATION.md — real-user and second-recording checks

Status: **PARTIAL (2026-12-19)**. The product flows below were verified end-to-end by API/browser traces during build tasks. Dedicated sessions with recruited target users and a second real cook are **pending founder recruitment** (no quotes or metrics are fabricated here). The demo voice itself is currently the disclosed synthetic fixture (`fixtures/demo/SYNTHETIC_NOTICE.md`), chosen by the founder because no real cook recording was available in the window; a real recording replaces it via the identical T13→T19/T20 flow.

## Verified by build traces (Fact, with evidence files)

| Check | Evidence |
|---|---|
| Ask answered/abstained/dedupe/events on preview | `docs/ask-api-test.md` (T14) |
| Kitchen gap loop: answer → exact-match → transcript ready | `docs/kitchen-test.md` (T17) |
| Demo ingestion (18 passages / 5 steps) + gap loop on preview | `proof/ingestion-trace.json`, `proof/gap-loop-preview.json` (T19) |
| Same on production (`https://as-told.amplify.app`) | `proof/production-ingestion-trace.json`, `proof/gap-loop-production.json` (T20) |
| Answer-key eval on production: 15/15 correct clips, 5/5 abstentions, 0 errors | `proof/eval-results.md` (T21; synthetic-voice upper-bound caveat included) |
| Second-recording pipeline robustness (different voice) | Preview private test recipes (`integration-test-sauce`, `browser-test-sauce-two`, different edge-tts voice) ingested to `ready` with passages/embeddings via the identical pipeline in T12 |

## Founder self-test (pending — to run by founder on production)

1. Open `https://as-told.amplify.app` logged out; ask “How much butter goes in at the end?” — expect her clip + quote + timestamp. ☐
2. Ask “Can I use honey instead of sugar?” — expect “She never said.” (if already answered in the seeded demo, ask a new unanswerable question instead, e.g. oven temperature). ☐
3. Open `/kitchen/demo`; record a short answer to any open question; confirm it appears as Answered and re-asking closes the loop. ☐
4. Start cook-along; play a step, move next/previous (buttons + Space/arrows). ☐
5. Sign up, create a recipe from a phone voice memo; confirm processing → ready. ☐
6. Recruit 2–3 target users (adult children who cook family dishes) for the same tasks; record verbatim confusion/trust reactions here. ☐
7. Recruit one additional real home cook recording for a private preview recipe; run 10-question check (shop.eval script pattern from T21). ☐

## Prioritized issues found by builder review (for T23+ fixes)

1. **Returning-browser stale deployment (skew protection):** a browser that visited an older deployment can stay pinned to it (cookie, up to 86400s), so repeat testers may see an older build while fresh visitors/judges get the latest. Mitigation used during build: verify via curl/fresh sessions. Product implication: final production deploy must be the last change before submission so pinned sessions age out; disclose in rehearsal notes.
2. **Ask latency variance:** Nebius embed+gate calls measured 1.1–7.9s on production eval (median 2.6s). UI shows a calm loading state; no fake progress. Acceptable for MVP; watch p95 in rehearsal.
3. **HTTP status quirks on Amplify hosting:** auth redirects serve a meta-refresh page (HTTP 200) and not-found pages return 200 at the HTTP layer (content correct). Functional for browsers/judges; noted for the accessibility/SEO pass.
4. **Synthetic demo caveat (largest):** eval numbers come from clean generated speech. Real accented/noisy kitchen audio will degrade ASR/retrieval/abstention — re-run `scripts/eval-ask.ts` after any real-cook reseeding.
