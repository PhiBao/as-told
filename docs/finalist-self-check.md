# Finalist-bar self-check (T28)

Judgement, scored 2026-12-19 against the built product (not the plan). Anchors per AGENTS.md §23: solid working event product = 7; works end-to-end today for its audience = 8+; WOW starts at 5, rises only for a named standout; top-10 bar = average 8+ with WOW 8+.

| Axis | Score | Evidence | Gap |
|---|---:|---|---|
| Technicality | 8 | SQL migrations + 5 RPC functions (pgvector match, atomic finalize/gap-create, rate limiter), RLS verified 10/10, Transcribe word-timestamp pipeline, deterministic chunking (26 unit tests), presigned S3, least-privilege IAM roles committed. | Bedrock blocked on this account → embeddings/gate on Nebius; AWS depth is Amplify/S3/Transcribe only. |
| Practicality | 8 | Logged-out demo + owner flows verified on preview AND production (create→ready→ask→gap→answer loop, cook modes, invite rotation). | No password reset/email verification; single-owner recipes. |
| Originality | 6 | Mechanism (verbatim retrieval + abstention + cook-answered gap loop) has no match in the 120-submission field; closest external apps do recording/cookbook/AI-answer, not this loop. | Demo execution is a synthetic voice, which dilutes the story judges would retell; headline adjacency to existing “grandma recipe voice” apps remains a perception risk. Real-cook reseed is the fix. |
| UI/UX | 8 | Bespoke token system, all states (loading/empty/error/abstained/answered), responsive layouts code-verified, contrast all AA-pass, accessibility checklist done. | No fresh pixel/keyboard browser pass this session (tool unavailable); tape ticks are small secondary targets. |
| WOW | 7 | Named standout: ask something she never said → “She never said” → cook answers in her voice → same question now answered. Verified via API on production with the synthetic voice. | Not scored 8: the moment has not been click-verified in a live browser this session, and the synthetic voice lowers emotional payoff vs a real cook. |
| Demo | 6 | API-level live run on production passes (butter answered, honey gap_exact, fresh abstention); SSR pages verified logged-out. | Browser click-through (playback, recorder, keyboard) not yet done by a human this session; founder manual pass pending (VALIDATION.md). |
| Presentation | 8 | README (AGENTS §12), architecture diagram (self-check OK), cost evidence, proof traces, security review — all in public repo. | Article + mandatory video are founder-owned and not yet produced (Gate 3 NEEDS-ME), so submission presentation is incomplete until then. |

**Average: 7.3/10. WOW: 7/10. Bar (8 / 8): NOT met yet — gap named and accepted with a concrete closing path:**

1. Replace synthetic demo audio with a real consenting cook recording (same T13→T19/T20 flow, ~30 min of seeding work) → Originality/Demo/WOW up.
2. Founder 5-minute browser click-through on production → Demo/WOW evidence.
3. Founder article + video per Terms → Presentation complete.

No score inflation: the mechanism is genuinely strong; the demo *execution* (synthetic voice + no human click pass) is what keeps this below the finalist bar today.
