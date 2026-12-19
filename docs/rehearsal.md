# Rehearsal + logged-out access check (T27)

Fact. Run 2026-12-19 against production `https://as-told.amplify.app` after the final production deploy (deployment `5eu4kzpqza`, SUCCEEDED; git HEAD at rehearsal start `3c8ac8f` + this task's docs). Method: logged-out `curl` from a fresh client (no skew-protection cookie — judge-equivalent routing to the latest deployment), plus the owner session cookie constructed for T20 seeding. Browser-automation tooling was unavailable this session, so interaction checks (playback clicks, keyboard walkthrough) are by curl/API evidence; see Gaps.

## Deploy state

- Production deploy: SUCCEEDED, Backend READY on branch `production`, 2 migrations applied (0 new). URL answers 200 (first home fetch 1.7s incl. cold backend wake).
- `aws amplifygen3 backend resume` takes no `--env` flag (command error recorded Dec 19); `app get` confirms Backend `READY`, so no resume was needed. Backend sleeps when idle and wakes in seconds — first-fetch timing above includes wake.
- Plan: Amplify Basic (never upgraded). Preview and production both live.

## Logged-out access check (every public link)

| URL | HTTP | Content verified |
|---|---|---|
| `https://as-told.amplify.app/` | 200 (1.7s first fetch) | Demo recipe: title, synthetic-voice notice, Ask panel, sample chips, gap list |
| `https://as-told.amplify.app/r/sunday-sauce` | 200 | Recipe view |
| `https://as-told.amplify.app/r/sunday-sauce/cook` | 200 | Cook Mode (step quote, controls) |
| `https://as-told.amplify.app/kitchen/demo` | 200 | Cook kitchen (open/answered questions) |
| `https://as-told.amplify.app/robots.txt` | 200 | — |
| `https://as-told.amplify.app/sitemap.xml` | 200 | Root + demo recipe entries |
| `https://as-told.amplify.app/icon.svg` | 200 | Stamp favicon |
| `https://github.com/PhiBao/as-told` | 200 | Public repo, README renders |
| `https://raw.githubusercontent.com/PhiBao/as-told/main/LICENSE` | 200 | MIT license |

Owner check (session cookie constructed in T20): `GET /recipes` 200 with empty-state + Sign out present (demo recipe is detached `owner_id=null` by design).

## Live ask rehearsal (production, logged out)

| Ask | Result |
|---|---|
| “How much butter goes in at the end?” | `answered`/`recording` — correct quote returned |
| “Can I use honey instead of sugar?” | `answered`/`gap_exact` — seeded generated gap answer returned with quote |
| “What temperature should my oven be?” (fresh) | `abstained` — new open gap `e9738dd9-d50d-4f59-beed-0456c511d6c4` created live |

## Gaps (honest)

- No live-browser click/keyboard/screen-reader pass this session (browser tool unavailable Dec 18–19). Interaction code paths are the same ones exercised via API traces (T14/T17/T19/T20) and SSR checks; founder should do one manual click-through of the 60-second flow before submitting (checklist in `VALIDATION.md`).
- Returning browsers may be skew-pinned to an older deployment for up to a day (Amplify skew protection, cookie max-age 86400s). Judges/AI scoring arrive fresh and get the latest deployment. Avoid further production changes after this deploy except Gate 3 fixes.
- Demo voice is synthetic (disclosed). A real cook recording + reseeding remains the top pre-submission upgrade.
