# Security review (T25)

Fact. Reviewed 2026-12-19. Evidence: `scripts/security-check.sh` (PASS, exit 0), `scripts/rls-check.ts` → `proof/rls-test-output.txt` (PASS 10/10 on preview), plus per-task adversarial traces cited below. No secrets are recorded in this file or the proof outputs.

## Threat model (summary)

Assets: private family recordings/transcripts (S3 + Postgres), auth sessions, capability cook links, AWS spend (Transcribe/Nebius/Amplify), and the integrity of answers (never invented text). Adversaries: unauthenticated internet visitors (all API routes are public URLs), authenticated strangers, malicious askers trying prompt injection or IDOR, and abusive uploaders burning transcription/model spend.

## Controls verified

- **AuthN/Z:** Better Auth email/password (cookie-store session; server reads via `createServerAuth`); every private page/route re-checks the session server-side (middleware is never the boundary). Non-owner/unknown resources return existence-hiding 404s (verified T10/T14 traces).
- **RLS + grants:** anon sees only `is_demo` rows; authenticated sees demo + own; `recipe_invites`/`ask_events`/`rate_limit_buckets` have no anon/authenticated grants (anon REST → 401). Second-user isolation proven live (`proof/rls-test-output.txt`): second user sees only the demo recipe/passages; owner sees own private recipe.
- **Capability links:** cook invite tokens are 32-byte random, stored only as SHA-256 hashes, revocable/rotatable (rotation verified T18: old token 404, new token 200); invalid format/token → generic 404 (T17 trace).
- **Uploads:** presigned PUTs only after server auth/validation; server-derived keys; MIME allowlist; HeadObject size caps (50 MB source / 5 MB answers) before Transcribe; duration caps (15 min / 60 s); no user-supplied paths.
- **LLM boundary:** gate model receives only question + DB candidate texts and may return only an index/`none` (strict validation in `src/lib/gate.ts`; invalid replies are service errors, never abstentions and never displayed text). No generated answer text exists in the code path; no TTS/cloning.
- **Rate limits:** DB-backed hashed-key limiter (raw IPs never stored): ask 40/min/IP, create 5/h/user, upload-url 20/h/user, kitchen answers 6/10min (demo) or 20/10min (token) per IP, invites 20/h/user. Limiter failure fails closed (503) for mutations.
- **Transport/headers:** security headers on all routes (`nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` with `microphone=(self)` only) verified live on preview + production by `security-check.sh`.
- **Storage:** bucket private (Block Public Access all true — verified), SSE-S3, presigned GET/PUT only (10 min PUT / 1 h GET).
- **IAM:** environment role is least-privilege custom role (not default PowerUserAccess) in `full` mode solely because Transcribe has no first-party integration; policies committed under `infra/iam/`; Transcribe data-access role limited to `s3:GetObject` on the one bucket. No AWS keys in app code (environment role credentials via default provider chain); Nebius key only as Amplify secret env var.
- **Secrets hygiene:** `security-check.sh` PASS — no tracked `.env` files, no AKIA/private-key patterns, `.env.example` names-only, `.env.local`/`.secrets/`/`amplify.local.json` ignored, no `NEXT_PUBLIC_` secrets (publishable key excluded by design), production npm audit critical=0 high=0.

## Adversarial tests run (evidence)

- Unauthenticated create → 401 (T10 live + RLS script check 6).
- Unknown slug ask → 404 existence-hiding (T14 trace).
- Invalid cook token → 404; rotated token → old 404/new 200 (T17/T18 traces).
- Duplicate unanswerable question → same open gap, no duplicate row (T14 trace).
- Prompt-injection resistance is structural: gate output validated to enum/range; question text is delimited as untrusted data in the system prompt; nothing outside the candidate list can be returned.
- RLS script (T25): anon/second-user/owner isolation across recipes+passages and private-table blocking — 10/10 PASS.

## Findings fixed during review

1. `security-check.sh` initially false-positived on `NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY` (public by design). Check refined to exclude the publishable key explicitly while still failing on any other `*_KEY`/`SECRET`/`TOKEN` behind a public prefix.
2. Earlier build fixes already in history: atomic gap-answer RPC prevents double-answer races (409 `question_not_open`); claim-then-finalize prevents duplicate ingestion; Nebius cold-start retries (T19) prevent spurious embedding failures being retried by users into spend.

## Residual risks accepted (disclosed)

- **Demo kitchen is public by design** (`/kitchen/demo`): anyone can record answers to demo gaps. Private-token kitchens are capability-gated; demo impact is confined to the demo recipe.
- **IP-based rate limiting is best-effort** (first forwarded hop); distributed abuse is bounded mainly by Transcribe/Nebius per-call costs and short clips.
- **No email verification/password reset in MVP:** account recovery is out of scope (disclosed on sign-in page + README limitations).
- **Cook capability URL in path** may appear in access logs/browser history; tokens are rotatable by the owner.
- **Synthetic demo voice** (founder-directed): disclosed in-app and in repo; a real recording should replace it before submission (see VALIDATION.md).
- **Amplify hosting quirks:** auth redirects are meta-refresh pages and not-found returns HTTP 200 at the edge (content correct) — functional for judges/browsers.

## Verdict

No high/critical findings open. Medium/low items are the accepted residuals above. Safe to proceed to T26/T27 (public repo + rehearsal), with the founder-only blockers (real cook recording, video, article) tracked in the Gate 3 checklist.
