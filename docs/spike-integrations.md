# Spike integrations (T07, completed under T12)

Fact. Dated 2026-12-16 (first run) with Bedrock retests through 2026-12-18. No secrets or env values recorded. The temporary spike route/script used for this test were deleted in T12 after recording results here; the fixture audio (`fixtures/spike/test.wav`, generated speech, not product content) remains as a test input.

## What was proven on the deployed preview (through the Amplify environment role)

Command: `npx tsx scripts/spike.ts` against `https://preview-bqg6--as-told.amplify.app/api/spike` (deployment `go8nyza96s`, first backend deploy: 2 migrations applied, Backend READY).

```text
uploaded spike/test.wav (188238 bytes) to as-told-audio-381492277789
spike/all: {"backend":true,"bedrock":{"error":"ValidationException: Operation not allowed"},"s3":{"put":true,"head":true,"presignedGetOk":true},"transcribe":{"jobName":"as-told-spike-1797427156153","status":"IN_PROGRESS"}}
poll 1: IN_PROGRESS
poll 2: IN_PROGRESS
poll 3: {"status":"COMPLETED"}
{"backendOk":true,"bedrockOk":false,"s3Ok":true,"transcribeCompleted":true}
```

Proven PASS:
- **Amplify backend service_role read** — signed Data API client (environment role credentials) read the `recipes` table on the deployed backend.
- **S3** — presigned PUT URL generation, HeadObject on the uploaded fixture, and presigned GET fetch all succeeded against the private bucket.
- **Amazon Transcribe** — batch job started through the environment role with `DataAccessRoleArn=as-told-transcribe-role` and reached `COMPLETED` (word-timestamp JSON fetched via the returned URI in the full pipeline from T12 onward).

## Bedrock: blocked on this account (retested Dec 16–18)

- Titan Text Embeddings V2 and Nova Lite/Micro invocation as root and through the deployed app: `ValidationException: Operation not allowed` (us-east-1/us-east-2/us-west-2).
- `get-foundation-model-availability`: `authorizationStatus: NOT_AUTHORIZED` (entitlement/region AVAILABLE) for both models.
- `put-use-case-for-model-access`: refused — "Your account is not authorized to perform this action. Please create a support case…"
- eu-west-1 Titan call returned: "Your account is currently being verified. Verification normally takes less than 2 hours…" — still blocked on retest 2026-12-18.

## Resolution (founder decision, 2026-12-18)

The hackathon Terms do not require Bedrock (RULES.md §2: Agent Toolkit + Amplify skill, Amplify free-tier deployment, one category tag, public repo, video, article, original app). Founder directed: keep the hack and use **Nebius TokenFactory** for embeddings/gate. Verified live 2026-12-18 with the founder's key (name only: `TOKENFACTORY_API_KEY`):

- `GET /v1/models` → 200, 24 models incl. `Qwen/Qwen3-Embedding-8B`.
- `POST /v1/embeddings` `Qwen/Qwen3-Embedding-8B` → dims 4096 default, **1024 with `dimensions:1024`**, norm 1.0 (matches existing `vector(1024)` schema; no migration change).
- `POST /v1/chat/completions` gate-style prompt → exact reply `1` from both `google/gemma-3-27b-it` and `Qwen/Qwen3-30B-A3B-Instruct-2507` (usage 65 prompt / 2 completion tokens on the test prompt). Gate model configured as the Qwen instruct model via `NEBIUS_GATE_MODEL`.

DECISIONS.md D27 and the ARCHITECTURE.md amendment record this change. Bedrock integrations connected during T06 were disconnected/removed in T12 cleanup; ingestion finalize (T12) was then re-verified end-to-end through Nebius embeddings (see TASKS.md progress notes).
