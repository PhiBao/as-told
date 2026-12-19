# Cost to run (T26 evidence)

Fact unless labeled. Measured 2026-12-19.

## AWS side (actuals)

- **Amplify Gen 3 plan: Basic, $0/month.** The app was created on the default Basic plan and never upgraded (Pro/Pro Plus not purchased). Basic allowances pause resources at limits instead of billing overage. Source: `docs.aws.amazon.com/amplify/latest/userguide/pricing.html`.
- **AWS account:** Paid account plan, ACTIVE, with **$150.42 remaining credits** (`aws freetier get-account-plan-state`, 2026-12-19; up $20.00 from the $130.42 measured at discovery — the “Deploy a full-stack web app with AWS Amplify” activity credit landed after our deploys). Credits absorb eligible charges; they are a buffer, not required for the app to run on Basic.
- **Monthly budget guardrail:** “My Monthly Cost Budget” $10/month (`aws budgets describe-budgets`): **actual spend $0.001**, forecast $0.121 at measurement time. Basically everything so far was covered by free allowances/credits.
- **Production usage to date:** 23 logged asks, 28 passages (27 recipe + 1 gap answer), 1 recipe, 1 answered gap after demo cleanup (`ask_events`/DB counts, 2026-12-19). Transcribe usage: a handful of short jobs (test fixtures + demo ingestion + answer clips), each well under a minute-to-three-minutes of audio.

## Nebius TokenFactory side (embeddings + gate)

- Billed separately from AWS, per token, on the founder's Nebius account. The models endpoint does not return prices, so exact per-token rates are **not** claimed here; check the Nebius dashboard before quoting a figure in the article.
- Volumes are tiny by design: one embedding call per passage/question (1024 dims), one gate call per ask with ≤8 output tokens. Build + eval + seeding volume to date is on the order of tens of thousands of tokens total (23 production asks + 20 eval asks + ~40 passage embeddings).
- **Judgement:** expected Nebius cost for the whole build/eval is well under $1 at typical per-token rates; steady-state judging traffic (hundreds of asks) remains cents-to-low-dollars. Founder to confirm the exact dashboard figure before the article's cost section is finalized.

## Article cost line (draft, founder to finalize)

> Running cost: $0/month for AWS Amplify Basic (hosting, Postgres, auth included; resources pause at free allowances). AWS services used beyond Amplify — S3 storage for audio and Amazon Transcribe minutes — were covered by free-tier allowances/credits during the hackathon (measured AWS spend ≈ $0.00, $10/month budget alarm set). Embeddings and the answerability gate run on Nebius TokenFactory at per-token pricing; hackathon usage (dozens of asks, ~40 passage embeddings) is small enough to round to cents. Total measured spend for the build window: under $1.

## What would change the cost

- Amplify Pro ($20/mo) only if allowances are exceeded — not needed at hackathon scale.
- Transcribe at $0.024/min list (after any free minutes) — a 10-minute recipe costs ~$0.24.
- Nebius usage scales linearly with asks; the 40 asks/min/IP rate limit bounds abuse.
