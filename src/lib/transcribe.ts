export interface WordToken {
  text: string;
  startMs: number;
  endMs: number;
}

const CLOSING_PUNCTUATION = new Set([".", ",", "?", "!", ";", ":", ")", "]", "}", "%", "»", "”", "’"]);
const OPENING_PUNCTUATION = new Set(["(", "[", "{", "“", "‘", "'"]);

interface TranscriptItem {
  type?: string;
  start_time?: string;
  end_time?: string;
  alternatives?: { content?: string }[];
}

/**
 * Parses an Amazon Transcribe batch result JSON into ordered word tokens.
 * Punctuation tokens attach to the previous word (closing) or prefix the
 * next word (opening), so joined text reads naturally without rewriting words.
 */
export function parseTranscriptItems(json: unknown): WordToken[] {
  const items = (json as { results?: { items?: TranscriptItem[] } })?.results?.items ?? [];
  const tokens: WordToken[] = [];
  let pendingPrefix = "";
  let doubleQuoteOpen = false;

  for (const item of items) {
    const content = item.alternatives?.[0]?.content ?? "";
    if (!content) continue;
    if (item.type === "pronunciation") {
      const startMs = Math.round(parseFloat(item.start_time ?? "0") * 1000);
      const endMs = Math.round(parseFloat(item.end_time ?? "0") * 1000);
      tokens.push({ text: pendingPrefix + content, startMs, endMs });
      pendingPrefix = "";
    } else if (item.type === "punctuation") {
      if (content === '"') {
        if (!doubleQuoteOpen) {
          pendingPrefix += content;
          doubleQuoteOpen = true;
        } else if (tokens.length > 0) {
          tokens[tokens.length - 1]!.text += content;
          doubleQuoteOpen = false;
        } else {
          pendingPrefix += content;
          doubleQuoteOpen = true;
        }
      } else if (CLOSING_PUNCTUATION.has(content) && tokens.length > 0) {
        tokens[tokens.length - 1]!.text += content;
      } else if (OPENING_PUNCTUATION.has(content)) {
        pendingPrefix += content;
      } else if (tokens.length > 0) {
        tokens[tokens.length - 1]!.text += content;
      } else {
        pendingPrefix += content;
      }
    }
  }

  if (tokens.length === 0) throw new Error("empty_transcript");
  return tokens;
}

export function tokensToText(tokens: readonly Pick<WordToken, "text">[]): string {
  return tokens.map((t) => t.text).join(" ");
}

/** Full joined transcript text (used for short gap-answer clips). */
export function transcriptTextFromJson(json: unknown): string {
  return tokensToText(parseTranscriptItems(json)).trim();
}
