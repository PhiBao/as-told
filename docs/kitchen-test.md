# Kitchen test trace (T17)

Fact. Verified 2026-12-18 on deployed preview against the test recipe `finalize-probe-sauce` (temporarily flagged demo, restored after). The answer clip used for this API-level test was the generated spike fixture voice uploaded through the real presigned flow; the browser recorder UI ships in `CookKitchen.tsx` and is rehearsed at T27. No secrets recorded.

| Step | Call | Result |
|---|---|---|
| 1 | `GET /api/kitchen/demo` (logged out) | 200 — openQuestions: "Can I use honey instead of sugar?" (gap created in T14 trace) |
| 2 | `POST /api/kitchen/demo/answers` `{questionId, mimeType:"audio/wav", durationMs:5030}` | 200 — presigned PUT URL + server-generated `audioKey` (`recipes/<id>/answers/<uuid>.wav`) |
| 3 | `PUT` fixture audio directly to S3 presigned URL | 200 |
| 4 | `POST /api/kitchen/demo/answers/complete` `{questionId, audioKey, durationMs}` | 200 — answer passage created (`pending` transcript), presigned playback URL returned |
| 5 | `POST /api/recipes/finalize-probe-sauce/ask` same honey question (logged out) | 200 — `answered` with `matchType:"gap_exact"` immediately (quote still null while transcript pending, as designed) |
| 6 | Poll `GET /api/kitchen/demo` ×2 (8s apart) | poll 1 `pending`; poll 2 `ready` with quote "Testing is told integration. Butter goes in first, then the onions." (Transcribe completed + Nebius re-embedding via reconcile-on-GET) |
| 7 | `GET /api/kitchen/invalid-token` | 404 `{error:{code:"not_found"}}` |

Also verified by unit tests (`invite.test.ts`, `kitchen.test.ts`): token format/hash, answer-key pattern scoped to recipe. Private-token flow uses the same handlers with `resolveKitchenRecipe` hash lookup + revoked check (invite creation/rotation UI lands in T18; the API paths are token-identical).
