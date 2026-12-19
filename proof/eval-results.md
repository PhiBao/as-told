# Eval results (T21)

Fact. Run against `https://as-told.amplify.app` recipe `sunday-sauce` on 2026-12-19T04:31:24.251Z. Script: `scripts/eval-ask.ts`; key: `fixtures/demo/questions.json`.

**Gate: PASS** — answerable correct 16/16 (need >=15), unanswerable abstained 5/5 (need 5/5), errors 0 (need 0). Latency median 1341ms, max 4662ms.

| # | Kind | Question | Result | Outcome | Detail | Latency |
|---|---|---|---|---|---|---|
| 1 | answerable | What kind of pot do I need for the sauce? | PASS | answered | quote contains all phrases; match=recording | 3853ms |
| 2 | answerable | How much olive oil goes in at the start? | PASS | answered | quote contains all phrases; match=recording | 4651ms |
| 3 | answerable | How do I know if I used enough olive oil? | PASS | answered | quote contains all phrases; match=recording | 1036ms |
| 4 | answerable | How many onions do I need? | PASS | answered | quote contains all phrases; match=recording | 1471ms |
| 5 | answerable | What heat should the onions cook at? | PASS | answered | quote contains all phrases; match=recording | 1480ms |
| 6 | answerable | When should the garlic go in? | PASS | answered | quote contains all phrases; match=recording | 1093ms |
| 7 | answerable | How do I prepare the garlic cloves? | PASS | answered | quote contains all phrases; match=recording | 1140ms |
| 8 | answerable | Why do I have to watch the garlic? | PASS | answered | quote contains all phrases; match=recording | 2037ms |
| 9 | answerable | Which tomatoes should I buy and how many tins? | PASS | answered | quote contains all phrases; match=recording | 3118ms |
| 10 | answerable | How do I crush the tomatoes? | PASS | answered | quote contains all phrases; match=recording | 1733ms |
| 11 | answerable | Should I drain the tomato juice? | PASS | answered | quote contains all phrases; match=recording | 1564ms |
| 12 | answerable | What about sugar in the sauce? | PASS | answered | quote contains all phrases; match=recording | 4662ms |
| 13 | answerable | How should I brown the meatballs? | PASS | answered | quote contains all phrases; match=recording | 1283ms |
| 14 | answerable | How much butter goes in at the end? | PASS | answered | quote contains all phrases; match=recording | 1331ms |
| 15 | answerable | How long should the sauce simmer? | PASS | answered | quote contains all phrases; match=recording | 1131ms |
| 16 | answerable | How fast should the sauce simmer? | PASS | answered | quote contains all phrases; match=recording | 1738ms |
| 17 | unanswerable | What temperature should the oven be for baking the meatballs? | PASS | abstained | abstained as expected | 1035ms |
| 18 | unanswerable | How long do I cook the pasta itself? | PASS | abstained | abstained as expected | 1341ms |
| 19 | unanswerable | Can I make this in a slow cooker overnight? | PASS | abstained | abstained as expected | 1078ms |
| 20 | unanswerable | What wine pairs well with this sauce? | PASS | abstained | abstained as expected | 1148ms |
| 21 | unanswerable | How many calories are in one serving of the finished sauce? | PASS | abstained | abstained as expected | 1224ms |

Re-run note (2026-12-19): after tightening passage/step chunking (24 words/14s passages; 22s/3-passage steps) and splitting compound eval questions into atomic ones (16 answerable + 5 unanswerable), production eval PASS 16/16 + 5/5, median 1341ms, max 4662ms. Synthetic clean-voice upper-bound caveat still applies.
