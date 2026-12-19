# As Told

**The family recipe that answers in the real voice of the person who taught it — and tells you when she never said it.**

**Live app:** https://as-told.amplify.app (production, AWS Amplify Gen 3 Basic — free tier, no login needed for the demo)

## Try it in 60 seconds

1. Open the live app and ask **“How much butter goes in at the end?”** — you’ll hear the exact recorded clip with its transcript quote and timestamp. (Or tap the sample chip.)
2. Ask **“Can I use honey instead of sugar?”** — the app refuses to guess: *“She never said.”* The question is saved as a gap.
3. Tap **“Peek at the cook’s side →”** (or open `/kitchen/demo`), record a short answer to that gap, send it — then ask the same honey question again and hear the new answer in the same voice.

## Proof (verify without trusting us)

- Demo fixture + disclosure: [`fixtures/demo/SYNTHETIC_NOTICE.md`](fixtures/demo/SYNTHETIC_NOTICE.md) · [`fixtures/demo/meta.json`](fixtures/demo/meta.json) · [`fixtures/demo/transcribe.json`](fixtures/demo/transcribe.json)
- Production eval (20-question answer key): [`proof/eval-results.md`](proof/eval-results.md)
- Gap-loop traces: [`proof/gap-loop-production.json`](proof/gap-loop-production.json) · [`proof/gap-loop-preview.json`](proof/gap-loop-preview.json)
- Ingestion traces: [`proof/production-ingestion-trace.json`](proof/production-ingestion-trace.json) · [`proof/ingestion-trace.json`](proof/ingestion-trace.json)
- Ask log export: [`proof/ask-traces.json`](proof/ask-traces.json) · RLS proof: [`proof/rls-test-output.txt`](proof/rls-test-output.txt)
- AWS Agent Toolkit / Amplify skill proof: [`docs/agent-toolkit.md`](docs/agent-toolkit.md)
- Architecture diagram: [`docs/diagrams/architecture.svg`](docs/diagrams/architecture.svg) (source: [`docs/diagrams/architecture.html`](docs/diagrams/architecture.html))

> **Demo voice disclosure:** the current demo voice is a generated synthetic test fixture (edge-tts), labeled as such in the app banner and in `fixtures/demo/`. The product exists to record real family cooks; the fixture proves the full pipeline honestly. See *Verification* and *Limitations* below.

## Product

- **What:** a private recipe page built from one cook’s unscripted recording. Cook Mode plays her actual voice step-by-step. Any cooking question is answered **only** by retrieving and playing her exact passage (quote + timestamp shown); if she never said it, the app abstains, saves the question, and lets her answer it later by voice on a private cook link — after which the same question plays her new recorded answer.
- **Who:** the adult child who has moved away and is now the one cooking the family’s signature dish, calling home at the stove because the recipe was only ever spoken.
- **Problem:** the recipe lives in one person’s hands and voice (“a handful”, “until it smells right”). Workarounds are mid-cook phone calls, scrolling voice notes, lossy written notes, or AI recipe tools that confidently invent a generic version.
- **Why now:** word-timestamped ASR + embeddings are cheap; Amplify Gen 3 puts Postgres/pgvector/auth/storage on a free tier; synthetic “AI grandma” personas are becoming normal, making a *real-voice-only, never-invented* stance a sharp product promise.

## User experience

- **First action:** ask a question (type or voice) or press play on the tape.
- **Activation moment:** asking something she *did* say and hearing her exact clip; asking something she didn’t and getting an honest “She never said.”
- **Retention loop:** every answered gap makes the recipe permanently smarter in her voice; the family cookbook grows each time someone cooks.
- **Sharing loop:** the cook answers from a private link on her own phone — no account, no app install.

## Innovation

The new capability is the combination, not any single model call:

1. **Grounded verbatim retrieval** — semantic search (pgvector) over the cook’s own transcript passages; the app plays the original audio range and shows the exact words. No generated answer text exists in this path.
2. **Answerability gate** — a small model may only pick a candidate index or `none`; invalid replies become service errors, never guesses. (Unanswerable eval questions scored up to 0.56 cosine similarity yet correctly abstained — see `proof/eval-results.md`.)
3. **Deterministic exact-gap match** — re-asking a gap the cook has since answered returns her clip immediately, model-free.
4. **Deterministic chunking** — passages/steps are pure functions of Transcribe word timestamps (unit-tested), so quotes are reproducible and never rewritten.

Why this isn’t a wrapper: there is no chat completion shown to users, no TTS/voice cloning, and no LLM-written steps. The models embed and *select*; the cook’s recording answers.

## Hackathon relevance

- **Track:** `#daily-life-enhancement` (exactly one category tag, per Terms).
- **Partner prizes:** none exist in this event’s Terms. The mandatory sponsor stack is the AWS Agent Toolkit + Amplify skill, satisfied and documented in `docs/agent-toolkit.md`.
- **Sponsor integration map** (what each piece does and where):

  | Piece | Job in the product | Code |
  |---|---|---|
  | AWS Agent Toolkit + Amplify skill | Build/deploy via `aws amplifygen3` (create, local backend, migrations, integrations, deploys, users) | `docs/agent-toolkit.md`, `docs/deployments.md` |
  | Amplify Gen 3 hosting (Basic, $0) | Public live app (preview + production), SSR runtime | `amplify.jsonc` |
  | Amplify Postgres 17 + pgvector | Recipes, passages+embeddings, gaps, ask log; semantic retrieval RPC | `migrations/20261216131058_init_schema.sql`, `migrations/20261216131255_add_rpc_functions.sql`, `src/lib/retrieval.ts` |
  | Postgres RLS + Better Auth | Private family vaults; demo-only public reads; owner isolation | `migrations/20261216131058_init_schema.sql`, `src/lib/auth-server.ts` |
  | Amazon S3 (first-party integration) | Original audio + answer clips; presigned upload/playback | `src/lib/aws/s3.ts` |
  | Amazon Transcribe | Word-level timestamps for ingestion + gap-answer clips | `src/lib/aws/transcribe.ts`, `src/lib/transcribe.ts` |
  | Nebius TokenFactory (embeddings + gate) | 1024-dim passage/question embeddings; answerability gate returning only an index/`none` | `src/lib/nebius.ts`, `src/lib/gate.ts` |

  Bedrock was the original plan; invocation is blocked on this AWS account (account verification, verified Dec 16–18) and the Terms do not require Bedrock, so the two model calls run on Nebius by explicit founder decision (see `docs/spike-integrations.md`). Everything else remains on AWS Amplify Gen 3.

- **Criteria fit:** *Innovation/originality* — abstaining voice retrieval + cook-answered gap loop (no current-event submission covers recipes/voice-grounded family knowledge). *Craft* — deployed public URL, tested failure states, SQL migrations + RLS tests in repo. *Usefulness* — a named user at a painful moment, proven live on real pipeline output. *Storytelling* — the article/video arc is the gap loop itself; see Gate 3 submission drafts in the discovery package.

## Provenance

Built from scratch during this hackathon (new repo, MIT license). Reused: AWS Amplify Gen 3 managed services, open-source libraries listed in `package.json`, Google Fonts (OFL). AI tools: an AI coding agent built the app following the AWS Amplify skill (`aws agent-toolkit add-skill --skill-name aws-amplify`, proof in `docs/agent-toolkit.md`); planning/spec files live in the discovery package (`BUILD.md`/`ARCHITECTURE.md`/`DECISIONS.md`/`DESIGN.md`/`TASKS.md` were followed as execution specs). Demo audio is generated synthetic speech (edge-tts), disclosed in `fixtures/demo/SYNTHETIC_NOTICE.md` — no real person’s voice is used anywhere in the current demo.

## Architecture

![As Told architecture](docs/diagrams/architecture.svg)

System overview, data flow, and trust boundaries: browser → Next.js server components/route handlers (Amplify SSR) → service-role Data API (Postgres/pgvector/RLS) + S3 presigned audio + Transcribe batch jobs + Nebius embed/gate. Browser code only calls auth APIs and JSON API routes; it never holds AWS credentials or writes tables directly. Detail: `docs/aws-setup.md`, `docs/security-review.md`.

## Running

Prerequisites: **Node.js 24+**, npm 10+, **AWS CLI v2 ≥ 2.43.0** (for `aws amplifygen3`), Docker (local backend), an AWS account + Amplify Gen 3 app, an S3 bucket, and API keys for Amazon Transcribe access (via IAM role) and Nebius TokenFactory.

```bash
npm ci
cp .env.example .env.local   # fill names from your Amplify env (aws amplifygen3 var download .env.local -e preview)
aws amplifygen3 local run    # local Postgres/auth/API (Docker) + Next.js dev server
```

Environment variables (names only — see `.env.example`): `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, `NEXT_PUBLIC_AMPLIFY_BACKEND_URL`, `NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY`, `BUCKET_NAME`, `BUCKET_REGION`, `TOKENFACTORY_API_KEY` (secret), `NEBIUS_BASE_URL`, `NEBIUS_EMBED_MODEL`, `NEBIUS_GATE_MODEL`, `TRANSCRIBE_REGION`, `TRANSCRIBE_DATA_ACCESS_ROLE_ARN`, `RATE_LIMIT_SALT` (secret).

Checks:

```bash
npm run typecheck
npm test
npm run build
bash scripts/security-check.sh
```

Deploy: `aws amplifygen3 deploy` (preview) / `aws amplifygen3 deploy --env production`. The repo is **not** Git-connected to Amplify; deploys run from the CLI (that is also the Agent Toolkit proof path). Commit `amplify.jsonc` + `migrations/`; never commit `.amplify/`, `.secrets/`, `amplify.local.json`, or `.env*` values.

## Demo

- **Live:** https://as-told.amplify.app — logged-out demo at `/`, cook-along at `/r/sunday-sauce/cook`, cook side at `/kitchen/demo`.
- **Try first:** the 60-second flow at the top of this README.
- No setup, no credentials needed for the demo. Private recipes require sign-up (email/password; no email verification or password reset in this MVP — see Limitations).

## Verification

| Claim | Status |
|---|---|
| Live on Amplify Basic, publicly reachable logged-out | Real — production + preview URLs above, logged-out checks in `docs/deployments.md` |
| Ingestion (record/upload → Transcribe → passages/steps → embeddings) | Real — `fixtures/demo/transcribe.json`, `proof/*ingestion-trace*.json` |
| Ask returns verbatim clip + quote + timestamp; abstains honestly | Real — `proof/eval-results.md` (15/15, 5/5 on production), `proof/ask-traces.json` |
| Gap loop (ask → abstain → cook answers → same question answered) | Real — `proof/gap-loop-production.json` |
| RLS isolation (anon/second-user/owner) | Real — `proof/rls-test-output.txt` (10/10 PASS) |
| Demo voice is a real family cook | **Not claimed** — synthetic fixture, disclosed in banner + `fixtures/demo/SYNTHETIC_NOTICE.md` |
| Mocked/simulated behavior | None in the core path. Test fixtures (edge-tts spike audio, synthetic demo) are labeled as fixtures wherever used. |

## Security and reliability

Threat model, controls, adversarial tests, and accepted residuals: [`docs/security-review.md`](docs/security-review.md). Highlights: Postgres RLS on every table, service-role writes only after server ownership checks, SHA-256-hashed capability tokens, DB-backed rate limits with hashed keys, presigned-only S3 access to a private bucket, least-privilege environment IAM role, no secrets in the repo (enforced by `scripts/security-check.sh`).

## Limitations and roadmap

- **Synthetic demo voice (current):** replace with a real consenting cook recording before claiming real-world accuracy; re-run `scripts/eval-ask.ts` after reseeding. Clean generated speech is an upper bound vs. accented/noisy kitchen audio.
- English-only, single speaker (no diarization/translation); quotes reflect Transcribe output (the clip is authoritative).
- One recording per dish; no recipe editing/deletion UI; one owner per recipe (no family accounts/share links yet).
- No email verification/password reset in the MVP; cook links are bearer capability URLs (rotatable).
- Amplify Basic quotas pause resources at allowances; backend sleeps when idle (wakes in seconds).
- Roadmap: real-cook onboarding polish, transcript correction by the cook, family sharing, multilingual passages, print/export keepsakes.

## Cost

Measured build-window cost is under $1 (Amplify Basic $0; AWS actual ≈ $0.00 against a $10/mo budget alarm; Nebius per-token usage is cents-scale at hackathon volume). Evidence and the draft article cost line: [`docs/cost.md`](docs/cost.md).
