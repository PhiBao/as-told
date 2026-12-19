export const DEMO_SAMPLE_QUESTIONS: {
  answered: string | null;
  unanswered: string | null;
} = {
  answered: "How much butter goes in at the end?",
  // Genuinely absent from the demo recording (verified: no wine mentioned) so
  // the chip demonstrates honest abstention. The honey question is answered
  // (seeded gap) and is shown as the "Answered later" card instead.
  unanswered: "Should I add red wine to the sauce?",
};

/**
 * Shown in the demo banner while the demo voice is the generated test
 * fixture (see fixtures/demo/SYNTHETIC_NOTICE.md). Set to null when a real
 * consenting cook recording replaces the synthetic audio.
 */
export const DEMO_VOICE_NOTICE: string | null =
  "Synthetic test voice — the product is made for real family recordings; this demo audio was generated to prove the pipeline.";
