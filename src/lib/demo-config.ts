export const DEMO_SAMPLE_QUESTIONS: {
  answered: string | null;
  unanswered: string | null;
} = {
  answered: "How much butter goes in at the end?",
  unanswered: "Can I use honey instead of sugar?",
};

/**
 * Shown in the demo banner while the demo voice is the generated test
 * fixture (see fixtures/demo/SYNTHETIC_NOTICE.md). Set to null when a real
 * consenting cook recording replaces the synthetic audio.
 */
export const DEMO_VOICE_NOTICE: string | null =
  "Synthetic test voice — the product is made for real family recordings; this demo audio was generated to prove the pipeline.";
