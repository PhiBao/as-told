# Synthetic demo audio — disclosure (not a real cook recording)

Founder decision (2026-12-18): no real home-cook recording was available within the build window, so the demo voice is a **generated test fixture**, used to prove the full technical pipeline (ingest → chunk → embed → ask/abstain → gap answer) end-to-end. It is labeled synthetic in the product demo banner, this notice, the README, and proof artifacts. It must not be presented as a real family cook recording.

- `audio.wav` — messy Sunday-sauce narration generated locally with edge-tts (`en-US-AvaNeural`, rate -5%) from the project-written `script.txt` (after the `---` separator). Duration ~3:09, 16 kHz mono WAV. No real person's voice, no third-party audio, no copyrighted text. Written by the project for this fixture; free to publish.
- `gap-answer-audio.wav` — same generated voice answering the deliberately-unanswered honey question, generated the same way (~18 s).
- `transcribe.json` — the real Amazon Transcribe word-timestamp output for `audio.wav`, fetched from the ingestion job during seeding.
- `meta.json` — seeding facts (slug, job name, passage/step counts, synthetic flag).

Deliberate properties for testing:

- Answers some questions verbatim (butter amount at the end, simmer time, olive oil).
- Never mentions honey — the honey-substitution question must abstain, create a gap, and later close via the generated gap-answer clip (exact-match path).
- Contains false starts/self-corrections like real rambling speech to exercise ASR/chunking honestly.

If a real consenting cook recording becomes available, it replaces `audio.wav` through the identical flow (T19/T20) and this notice is removed; the gap-answer clip must then be a real recording in the same voice.
