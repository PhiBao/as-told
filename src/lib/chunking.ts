import type { WordToken } from "./transcribe";
import { tokensToText } from "./transcribe";

export const SENTENCE_PAUSE_MS = 2000;
export const TINY_SENTENCE_WORDS = 4;
export const TINY_MERGE_GAP_MS = 1200;
export const MAX_PASSAGE_WORDS = 24;
export const MAX_PASSAGE_MS = 14000;
export const PASSAGE_GAP_MS = 2500;
export const STEP_PAUSE_MS = 2500;
export const MAX_STEP_MS = 22000;
export const MAX_STEP_PASSAGES = 3;

export interface PassageDraft {
  chunk_index: number;
  step_index: number;
  quote_text: string;
  retrieval_text: string;
  start_ms: number;
  end_ms: number;
}

export interface ChunkResult {
  passages: PassageDraft[];
  stepsCount: number;
  durationMs: number;
}

const SENTENCE_END = /[.!?]$/;

function splitSentences(tokens: readonly WordToken[]): WordToken[][] {
  const sentences: WordToken[][] = [];
  let current: WordToken[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx]!;
    current.push(token);
    const next = tokens[idx + 1];
    const endsSentence = SENTENCE_END.test(token.text);
    const pauseBreak = next !== undefined && next.startMs - token.endMs > SENTENCE_PAUSE_MS;
    if ((endsSentence || pauseBreak) && current.length > 0) {
      sentences.push(current);
      current = [];
    }
  }
  if (current.length > 0) sentences.push(current);
  return sentences;
}

function gapBetween(a: readonly WordToken[], b: readonly WordToken[]): number {
  return b[0]!.startMs - a[a.length - 1]!.endMs;
}

function mergeTinySentences(sentences: WordToken[][]): WordToken[][] {
  const out: WordToken[][] = [];
  let buffer: WordToken[] = [];
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i]!;
    buffer = buffer.concat(sentence);
    const next = sentences[i + 1];
    const isTiny = sentence.length < TINY_SENTENCE_WORDS;
    const nextGap = next ? gapBetween(sentence, next) : Number.POSITIVE_INFINITY;
    if (isTiny && next && nextGap <= TINY_MERGE_GAP_MS) {
      continue; // keep accumulating into the next sentence
    }
    out.push(buffer);
    buffer = [];
  }
  if (buffer.length > 0) out.push(buffer);
  return out;
}

function splitLongSentence(sentence: readonly WordToken[]): WordToken[][] {
  if (sentence.length <= MAX_PASSAGE_WORDS) return [sentence.slice()];
  const TARGET = 14;
  const MIN_PART = 8;
  const MAX_PART = MAX_PASSAGE_WORDS;

  // Prefer a comma/clause boundary nearest the target.
  let bestIdx = -1;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = MIN_PART; i <= Math.min(MAX_PART, sentence.length - MIN_PART); i++) {
    const prev = sentence[i - 1]!;
    if (/[,;:]$/.test(prev.text)) {
      const dist = Math.abs(i - TARGET);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
  }
  // Otherwise the largest word gap within range.
  if (bestIdx === -1) {
    let bestGap = -1;
    for (let i = MIN_PART; i <= Math.min(MAX_PART, sentence.length - MIN_PART); i++) {
      const gap = sentence[i]!.startMs - sentence[i - 1]!.endMs;
      if (gap > bestGap) {
        bestGap = gap;
        bestIdx = i;
      }
    }
  }
  if (bestIdx === -1) bestIdx = MAX_PASSAGE_WORDS;

  const left = sentence.slice(0, bestIdx);
  const right = sentence.slice(bestIdx);
  return [...splitLongSentence(left), ...splitLongSentence(right)];
}

interface PassageUnit {
  tokens: WordToken[];
}

function buildPassageUnits(sentences: WordToken[][]): PassageUnit[] {
  const units: PassageUnit[] = [];
  let current: WordToken[] = [];

  const flush = () => {
    if (current.length > 0) {
      units.push({ tokens: current });
      current = [];
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > MAX_PASSAGE_WORDS) {
      flush();
      for (const part of splitLongSentence(sentence)) {
        units.push({ tokens: part });
      }
      continue;
    }
    if (current.length === 0) {
      current = sentence.slice();
      continue;
    }
    const candidateWords = current.length + sentence.length;
    const candidateDuration = sentence[sentence.length - 1]!.endMs - current[0]!.startMs;
    const gap = gapBetween(current, sentence);
    if (candidateWords <= MAX_PASSAGE_WORDS && candidateDuration <= MAX_PASSAGE_MS && gap <= PASSAGE_GAP_MS) {
      current = current.concat(sentence);
    } else {
      flush();
      current = sentence.slice();
    }
  }
  flush();
  return units;
}

/**
 * Deterministic transcript → passages + steps. No model is involved and no
 * word is rewritten: every quote is the joined token text verbatim.
 */
export function chunkTokens(tokens: readonly WordToken[]): ChunkResult {
  if (tokens.length === 0) throw new Error("empty_transcript");

  const sentences = mergeTinySentences(splitSentences(tokens));
  const units = buildPassageUnits(sentences);

  const passages: PassageDraft[] = [];
  let stepIndex = 1;
  let stepStartMs = units[0]!.tokens[0]!.startMs;
  let inStep = 0;
  let prevEndMs: number | null = null;

  units.forEach((unit, i) => {
    const startMs = unit.tokens[0]!.startMs;
    const endMs = unit.tokens[unit.tokens.length - 1]!.endMs;
    if (inStep > 0) {
      const pauseBreak = prevEndMs !== null && startMs - prevEndMs >= STEP_PAUSE_MS;
      const durationBreak = startMs - stepStartMs >= MAX_STEP_MS;
      const countBreak = inStep >= MAX_STEP_PASSAGES;
      if (pauseBreak || durationBreak || countBreak) {
        stepIndex += 1;
        stepStartMs = startMs;
        inStep = 0;
      }
    }
    const quote = tokensToText(unit.tokens);
    passages.push({
      chunk_index: i,
      step_index: stepIndex,
      quote_text: quote,
      retrieval_text: quote,
      start_ms: startMs,
      end_ms: endMs,
    });
    inStep += 1;
    prevEndMs = endMs;
  });

  const last = passages[passages.length - 1]!;
  return {
    passages,
    stepsCount: stepIndex,
    durationMs: Math.max(last.end_ms + 500, 0),
  };
}
