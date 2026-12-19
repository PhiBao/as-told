# Accessibility checklist (T24)

Fact/Judgement. Audited 2026-12-19 by code inspection against DESIGN.md §3 (accessibility rules) + deployed-page HTML checks. Live keyboard/screen-reader pass requires a browser session and is scheduled in the T27 rehearsal; items that need a human ear/AT are marked as such rather than claimed.

## Verified in code/deployment

| Check | Result | Evidence |
|---|---|---|
| Skip link | PASS | `Skip to content` first focusable element in root layout, targets `#content` present on all pages |
| Focus visible | PASS | Global `:focus-visible` 3px teal outline + offset; inputs get teal outline on focus |
| Heading order | PASS (fixed T24) | Single h1 per page (recipe title / page titles / sr-only h1 added to Cook Mode this task); Ask h2, gaps h3, kitchen h2/h3 sections |
| Labels | PASS | All inputs labeled (Ask input has sr-only label; sign-in/create fields labeled; file input has htmlFor label); icon-only buttons have aria-labels (play/pause with step context, mic, tape ticks with step+time) |
| Live regions | PASS | Ask result region `aria-live=polite`; recording timer/state `aria-live=polite` (not per-second announcements); ProcessingStatus card live; kitchen notice live |
| Contrast | PASS | All token text pairs ≥4.5:1 computed (see `docs/design-review.md` table) |
| Color not sole signal | PASS | Answered/abstained/open/recording/error states always pair color with text labels and icons/shapes |
| Reduced motion | PASS | `@media (prefers-reduced-motion: reduce)` kills animation/transition durations; answer-card animation disabled |
| Touch targets | PASS with one noted exception | Primary buttons/inputs/chips ≥44px (most 48–56px); tape tick buttons are intentionally small secondary targets (track height) with step cards as the ≥44px primary path — noted in design review |
| Keyboard operable | PASS (code-level) | All interactions are native `<button>`/`<a>`/`<input>`; step cards are buttons; Cook Mode Space/arrows gated off when focus is in inputs/buttons/links |
| Zoom/reflow | PASS (code-level) | Fluid max-widths, `minmax(0,…)` grid tracks, `min-width:0` on step text; no fixed pixel heights clipping content |
| Audio alternatives | PASS | Every audio clip pairs with visible verbatim transcript text; native controls retained on recorder previews |
| Decorative SVG | PASS | Icons/brand marks `aria-hidden`; status conveyed in text |

## Failure-state checks (implemented, endpoints verified in earlier tasks)

- Mic denied/unsupported: inline explanation + upload fallback (create/kitchen recorders).
- Upload/network failure: retry retained recording blob (create form keeps created slug + blob; kitchen recorder keeps blob).
- Processing failed (transcription/empty speech/embedding): specific copy + Try again (`ProcessingStatus`).
- Ask 429/503/network: neutral error card with Retry, explicitly "Nothing was saved as a question" — never styled as abstention.
- Audio load failure/autoplay block: inline "Audio didn't load. Try again." + Play fallback button on tape/step/answer controls.
- Invalid/expired recipe or cook links: shared not-found page (no existence leak for private recipes).
- Duplicate question: existing open gap returned (T14 trace).
- Already-answered race in kitchen: 409 → refresh guidance.
- Backend cold start: loading shell copy ("Waking the kitchen…") + honest phase polling, no fake percentages.

## Deferred to T27 rehearsal (needs a live browser/AT)

- Full keyboard-only walkthrough of `/`, Cook Mode, `/signin`, `/create`, `/recipes`, `/kitchen/demo` (Tab order, visible focus at each stop, no traps).
- Screen-reader pass (NVDA/VoiceOver) for Ask outcome announcements and recording state.
- 200% zoom + 320px width visual check; favicon legibility at 16px in a real tab.
- Mic-permission-denied live test in a real browser profile.

No WCAG certification is claimed.
