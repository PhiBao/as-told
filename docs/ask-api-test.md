# Ask API test trace (T14)

Fact. Verified 2026-12-18 on the deployed preview (`https://preview-bqg6--as-told.amplify.app`) against the ready test recipe `finalize-probe-sauce`, temporarily flagged `is_demo=true` for logged-out testing and restored to `false` immediately after. No secrets recorded; presigned URLs omitted.

| # | Question | HTTP | Outcome | Evidence |
|---|---|---|---|---|
| 1 | What goes in first? | 200 | `answered` (`recording`) | Quote returned verbatim: "Testing is told integration. Butter goes in first, then the onions." — `startMs 130`, `endMs 5030`; presigned `audioUrl` returned and a ranged GET returned 206 with audio bytes. |
| 2 | Can I use honey instead of sugar? | 200 | `abstained` | Gap created `eb2d1fa4-59e1-4584-8297-86f0be84c3bf`, status `open`. No answer text generated. |
| 3 | can i use honey instead of sugar (re-ask, no punctuation/case change) | 200 | `abstained` | Same gap id returned (unique open-gap index dedupes). |
| 4 | What goes in first? (unknown slug `nope-test`) | 404 | `not_found` | Existence-hiding error shape `{error:{code,message}}`. |

`ask_events` rows recorded for all three completed asks:

```text
answered    recording  "What goes in first?"               top_similarity 0.649  latency 1567ms
abstained              "Can I use honey instead of sugar?" top_similarity 0.558  latency 1972ms
abstained              "can i use honey instead of sugar"  top_similarity 0.532  latency 2308ms
```

Notes:
- The unanswerable questions had substantial cosine similarity (0.53–0.56) to the only passage, yet the gate correctly abstained — evidence for keeping an answerability gate rather than a similarity threshold alone.
- Embeddings and gate calls run on Nebius TokenFactory (DECISIONS D27); the gate model can only return a candidate index or `none`, and the server derives quote/audio/timestamps from Postgres rows.
- Unauthenticated create still returns 401 (verified in T10); Ask on a private recipe by a non-owner returns 404 by the same existence-hiding rule (owner check in `askQuestion`).
