# Eval results (T21)

Fact. Run against `https://as-told.amplify.app` recipe `sunday-sauce` on 2026-12-19T03:12:14.460Z. Script: `scripts/eval-ask.ts`; key: `fixtures/demo/questions.json`.

**Gate: PASS** — answerable correct 15/15 (need >=14), unanswerable abstained 5/5 (need 5/5), errors 0 (need 0). Latency median 2593ms, max 7881ms.

| # | Kind | Question | Result | Outcome | Detail | Latency |
|---|---|---|---|---|---|---|
| 1 | answerable | What kind of pot do I need for the sauce? | PASS | answered | quote contains all phrases; match=recording | 4620ms |
| 2 | answerable | How much olive oil goes in at the start? | PASS | answered | quote contains all phrases; match=recording | 1105ms |
| 3 | answerable | How do I know if I used enough olive oil? | PASS | answered | quote contains all phrases; match=recording | 1210ms |
| 4 | answerable | How many onions do I need? | PASS | answered | quote contains all phrases; match=recording | 5049ms |
| 5 | answerable | What heat should the onions cook at? | PASS | answered | quote contains all phrases; match=recording | 1892ms |
| 6 | answerable | When does the garlic go in? | PASS | answered | quote contains all phrases; match=recording | 7881ms |
| 7 | answerable | How do I prepare the garlic cloves? | PASS | answered | quote contains all phrases; match=recording | 5599ms |
| 8 | answerable | Why do I have to watch the garlic? | PASS | answered | quote contains all phrases; match=recording | 1308ms |
| 9 | answerable | Which tomatoes should I buy and how many tins? | PASS | answered | quote contains all phrases; match=recording | 2190ms |
| 10 | answerable | How do I crush the tomatoes? | PASS | answered | quote contains all phrases; match=recording | 2098ms |
| 11 | answerable | Should I drain the tomato juice? | PASS | answered | quote contains all phrases; match=recording | 2710ms |
| 12 | answerable | What about sugar in the sauce? | PASS | answered | quote contains all phrases; match=recording | 2126ms |
| 13 | answerable | How should I brown the meatballs? | PASS | answered | quote contains all phrases; match=recording | 4327ms |
| 14 | answerable | How much butter goes in at the end? | PASS | answered | quote contains all phrases; match=recording | 2984ms |
| 15 | answerable | How long should the sauce simmer and how fast? | PASS | answered | quote contains all phrases; match=recording | 1089ms |
| 16 | unanswerable | What temperature should the oven be for baking the meatballs? | PASS | abstained | abstained as expected | 2593ms |
| 17 | unanswerable | How long do I cook the pasta itself? | PASS | abstained | abstained as expected | 1704ms |
| 18 | unanswerable | Can I make this in a slow cooker overnight? | PASS | abstained | abstained as expected | 6208ms |
| 19 | unanswerable | What wine pairs well with this sauce? | PASS | abstained | abstained as expected | 1788ms |
| 20 | unanswerable | How many calories are in one serving of the finished sauce? | PASS | abstained | abstained as expected | 3419ms |

Note (Judgement/Fact): the demo voice is the disclosed synthetic edge-tts fixture (see fixtures/demo/SYNTHETIC_NOTICE.md), whose clean studio-like speech is easier for ASR/retrieval than a real kitchen recording. These numbers are an upper bound; re-run this exact key (or a fresh key) against a real cook recording before claiming equivalent accuracy for accented/noisy speech.
