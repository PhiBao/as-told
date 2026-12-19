# AWS setup (T06)

Fact. Applied 2026-12-16 UTC with the local AWS CLI as root of account 381492277789, region us-east-1. Policy/trust JSON actually applied is committed under `infra/iam/`. No credential values are recorded here.

## S3 bucket

- Bucket: `as-told-audio-381492277789` (created this task), `arn:aws:s3:::as-told-audio-381492277789`
- Public access block: all four settings true. Encryption: SSE-S3 (AES256) by default. Versioning: off (default).
- CORS: origins `https://preview-bqg6--as-told.amplify.app`, `http://localhost:3000`; methods PUT/GET/HEAD; headers content-type/range; expose ETag; max age 3600. (Production origin added at T20.)
- Keys: `recipes/<recipeId>/source.<ext>`, `recipes/<recipeId>/answers/<uuid>.<ext>`, temporary `spike/test.wav` (T07).

## IAM roles

- `as-told-transcribe-role` — trust `transcribe.amazonaws.com` (SourceAccount condition); inline policy `as-told-transcribe-read`: `s3:GetObject` on the bucket objects. Applied from `infra/iam/transcribe-*.json`.
- `as-told-env-role` — trust `amplifygen3.amazonaws.com` scoped to this account/app environments; inline policy `as-told-env-policy`: `amplifygen3:Connect` on env branches, `signin:CreateOAuth2Token`, S3 bucket object/list actions, `bedrock:InvokeModel` on the two pinned foundation models only, Transcribe Start/Get job, `iam:PassRole` on the transcribe role (PassedToService condition), CloudWatch Logs write. Applied from `infra/iam/amplify-env-*.json`. Attached to preview with `aws amplifygen3 env edit --env preview --role-arn arn:aws:iam::381492277789:role/as-told-env-role --role-permissions-mode full` (confirmed in output). Production attachment at T20.

## Integrations (preview connected; take effect next deploy)

- `as-told-audio` (s3) → `BUCKET_NAME`, `BUCKET_REGION` (verified via `integration get`).
- `as-told-embed` (bedrock, pinned `amazon.titan-embed-text-v2:0`, prefix EMBED) → `EMBED_BEDROCK_REGION`, `EMBED_BEDROCK_MODEL_ID`.
- `as-told-gate` (bedrock, pinned `amazon.nova-lite-v1:0`, prefix GATE) → `GATE_BEDROCK_REGION`, `GATE_BEDROCK_MODEL_ID`.

Exact names confirmed with `aws amplifygen3 integration get --name <n> --output json`; they match `.env.example`.

## Environment variables (preview)

Plain: `TRANSCRIBE_REGION=us-east-1`, `TRANSCRIBE_DATA_ACCESS_ROLE_ARN=arn:aws:iam::381492277789:role/as-told-transcribe-role`.
Secrets (values never printed/committed): `RATE_LIMIT_SALT`, temporary `SPIKE_SECRET` (removed after T12), each set via stdin with `--secret`.
Local script env: `aws amplifygen3 var download .env.local -e preview` (gitignored) plus the two secret values appended locally by the builder; never committed.

## Known blocker at T06 time: Bedrock model invocation authorization

Before connecting integrations, each model was invoked once as root, per Amplify guidance. Results at 2026-12-16 ~13:15 UTC:

- Titan Text Embeddings V2 (`InvokeModel`) and Nova Lite / Nova Micro (`Converse`) in us-east-1/us-east-2/us-west-2: `ValidationException: Operation not allowed`.
- `aws bedrock get-foundation-model-availability`: `authorizationStatus: NOT_AUTHORIZED`, `entitlementAvailability: AVAILABLE`, `regionAvailability: AVAILABLE` for both models.
- `aws bedrock put-use-case-for-model-access` (Anthropic FTU form): `Your account is not authorized to perform this action. Please create a support case...`
- Same Titan call in eu-west-1 returned the revealing message: `Your account is currently being verified. Verification normally takes less than 2 hours. Until your account is verified, you may not have access to this operation.`

Inference: the account is in an anti-fraud/verification hold for Bedrock Runtime (a known new-account behavior; listing models works, invocation is blocked account-wide). Integration registration itself succeeded for both pinned models. The T07 spike retests invocation through the environment role; if verification has completed by then, the spike passes. If still blocked, founder actions are: open the Bedrock console playground once (accept any terms prompts), wait for verification, or open a support case per the error message. No workaround/stub is used in code.

## Production environment (T20, 2026-12-18)

- S3 integration `as-told-audio` also connected to production (same bucket).
- Plain vars: `TRANSCRIBE_REGION=us-east-1`, `TRANSCRIBE_DATA_ACCESS_ROLE_ARN=arn:aws:iam::381492277789:role/as-told-transcribe-role`, `NEBIUS_BASE_URL=https://api.tokenfactory.nebius.com/v1`, `NEBIUS_EMBED_MODEL=Qwen/Qwen3-Embedding-8B`, `NEBIUS_GATE_MODEL=Qwen/Qwen3-30B-A3B-Instruct-2507`.
- Secrets: `TOKENFACTORY_API_KEY`, `RATE_LIMIT_SALT` (fresh random value for production; values never printed/committed).
- Environment role: `as-told-env-role` attached with `--role-permissions-mode full` (same least-privilege role/policies as preview, committed under `infra/iam/`).
- No `SPIKE_SECRET` in production (spike route deleted in T12).
