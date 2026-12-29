/**
 * Detects script and short-reply language carryover hints so Arno replies in
 * the exact language and script of the user's message (and keeps the previous
 * language for short neutral messages like "ok").
 */

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;
const LATIN_LETTER = /[A-Za-zÀ-ÖØ-öø-ÿ]/;

const NEUTRAL_SHORT_TOKENS = new Set([
  "ok",
  "okay",
  "k",
  "kk",
  "yep",
  "yeah",
  "yes",
  "no",
  "nah",
  "nope",
  "lol",
  "haha",
  "hahaha",
  "mdr",
  "wow",
  "waw",
  "nice",
  "cool",
  "good",
  "great",
  "done",
  "go",
  "continue",
  "more",
  "thx",
  "ty",
  "thanks",
  "100",
]);

const DARJA_LATIN_WORDS = new Set([
  "wach",
  "rak",
  "rani",
  "khoya",
  "khouya",
  "kho",
  "sahit",
  "saha",
  "rfedt",
  "klit",
  "lyoum",
  "lyom",
  "bzzf",
  "bezzaf",
  "bzaf",
  "machi",
  "mchi",
  "bghit",
  "chhal",
  "kifach",
  "mlih",
  "ta3",
  "dial",
  "walah",
  "wallah",
  "salam",
  "slm",
  "azdam",
  "hmd",
  "hamdoullah",
  "yak",
  "win",
  "chkoune",
  "wech",
]);

// Arabizi words combining Latin letters with 2/3/5/7/9 (e.g. m3a, sba7, 9ahwa).
const ARABIZI_WORD = /\b(?:[a-z]+[23579][a-z]*|[23579][a-z]{2,})\b/i;

export function isShortNeutralMessage(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  // Numbers, punctuation, or emojis only.
  if (!ARABIC_SCRIPT.test(trimmed) && !LATIN_LETTER.test(trimmed)) return true;

  const cleaned = trimmed
    .toLowerCase()
    .replace(/[!?.…,;:]+/g, "")
    .trim();
  if (!cleaned) return true;

  const words = cleaned.split(/\s+/);
  return words.length <= 2 && words.every((word) => NEUTRAL_SHORT_TOKENS.has(word));
}

function isLatinDarja(text: string): boolean {
  if (ARABIZI_WORD.test(text)) return true;
  const words = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return words.some((word) => DARJA_LATIN_WORDS.has(word));
}

function classifyScript(text: string): string | null {
  const hasArabic = ARABIC_SCRIPT.test(text);
  const hasLatin = LATIN_LETTER.test(text);

  if (hasArabic && !hasLatin) {
    return "Reply in Algerian Darja using Arabic script ONLY (never Modern Standard Arabic for Darja; only use Arabic if the user explicitly wrote formal MSA).";
  }
  if (hasLatin && !hasArabic && isLatinDarja(text)) {
    return "Reply in Algerian Darja using Latin letters ONLY (matching the user's Latin/Arabizi style; never use Arabic script and never use Modern Standard Arabic).";
  }
  return null;
}

export function detectLanguageHint(messages: { role: string; content: string }[]): string | null {
  const userMessages = messages.filter((m) => m.role === "user");
  const last = userMessages[userMessages.length - 1]?.content ?? "";

  if (isShortNeutralMessage(last)) {
    const previous = [...userMessages]
      .slice(0, -1)
      .reverse()
      .find((m) => !isShortNeutralMessage(m.content));

    if (!previous) return null;
    const prevRule = classifyScript(previous.content);
    return prevRule
      ? `The user's last message is very short/neutral; keep the exact language and script of their previous message ("${previous.content.slice(0, 80)}"). ${prevRule}`
      : `The user's last message is very short/neutral; keep the exact language and script of their previous message ("${previous.content.slice(0, 80)}").`;
  }

  return classifyScript(last);
}
