# Design review (T23)

Fact/Judgement. Reviewed 2026-12-19 against DESIGN.md after T15–T18 shipped. Method: token/contrast computation, component-code audit against the anti-slop list, and logged-out SSR HTML checks on deployed preview/production (live browser screenshots were taken at T08; the browser automation tool was unavailable Dec 18–19, so pixel-level re-verification is scheduled in the T27 rehearsal — gaps are named below rather than claimed).

## Contrast (computed WCAG ratios, all pass AA for normal text ≥4.5:1)

| Pair | Ratio | Verdict |
|---|---|---|
| ink on paper / paper-raised | 14.41 / 15.86 | AA pass |
| ink-soft on paper / paper-raised | 6.95 / 7.65 | AA pass |
| ink-muted on paper (≥14px medium only) | 4.76 | AA pass |
| tomato-deep on paper / honey-wash | 7.26 / 7.01 | AA pass |
| cream on tomato (buttons) | 5.46 | AA pass |
| cream on tomato-deep hover | 7.99 | AA pass |
| olive on olive-wash | 4.70 | AA pass |
| danger on paper-raised | 7.16 | AA pass |
| teal focus on paper (non-text ≥3:1) | 6.37 | AA pass |

No raw hex colors in components (only `themeColor` metadata in `layout.tsx` and the favicon SVG itself); all surfaces use DESIGN.md tokens.

## Screen-by-screen findings

- **Header/Footer:** stamp + wordmark + descriptor per DESIGN §2/§4.1; signed-in/out states wired (T09/T18). Fixed this task: mobile header height token now 56px ≤767px per spec (was 64px everywhere).
- **Recipe page:** demo banner (with synthetic-voice notice while the fixture is synthetic), eyebrow/title/byline, real-timestamp tape ticks (no fake waveform anywhere — `grep` clean for decorative bars), step cards with hanging numerals + verbatim quotes, sticky Ask rail on desktop / Ask-first on mobile via `.recipe-grid` order. SSR-verified logged-out on preview + production (T15/T19/T20).
- **Ask states:** idle/loading (static bars, no shimmer)/answered (quote + timestamp + clip progress)/abstained (honey card, “She never said.”)/error (danger border + Retry, never styled as abstention) all implemented per DESIGN §4.2. Autoplay attempt with visible Play fallback.
- **Cook Mode:** large quote type token, 64px play control, 56px prev/next, keyboard shortcuts gated to non-input/non-button focus per spec.
- **Kitchen:** one-hand 56px record/send buttons, honey-bar open cards, olive answered cards, demo banner + privacy footers, empty states with cook name interpolated (no hardcoded placeholder names in generic components).
- **Auth/Create/Recipes:** labeled fields, consent interpolation, status pills are text+shape (not color-only), empty states present.
- **Motion:** only the 200ms answer-card rise + recording pulse; `prefers-reduced-motion` disables animation. No parallax/gradients/glass/bento/emoji icons; icons are inline SVG strokes.

## Fixes applied in T23

1. Mobile `--header-h: 56px` under 768px.
2. Tape tick hit area enlarged (full track height, 14px min width; ticks remain a secondary control — step cards are the primary ≥44px targets).

## Remaining gaps (named, not hidden)

- No fresh pixel screenshots at 1280/390/360px this pass (browser tool unavailable); layout verified structurally + by SSR. Re-screenshot in T27 rehearsal if a browser is available, especially: sticky Ask rail overlap, Cook Mode quote size on 360px, kitchen recorder card density.
- Tape ticks are <44px tall (track height 28px); step cards + tape play button are the accessible primary paths.
- Returning-browser deployment pinning (Amplify skew protection) can show repeat testers an older build — see VALIDATION.md issue #1.
