/**
 * Language-aware helpers for the hands-free audio studios. Cards are often Arabic (or Hebrew,
 * Chinese, ...): speaking them with an English voice and scoring a spoken answer against the
 * card with an ASCII-only filter both break for any non-Latin text.
 *
 * The script detection is held once, in `@learning-hub/core/platform-speech-text` (spec 25,
 * PLAT-966), so synthesis and scoring cannot disagree about a card's language.
 */
import { detectSpeechLang } from '@learning-hub/core/platform-speech-text/index'

export { detectSpeechLang }

/** Lower-case, strip diacritics and punctuation; keeps letters and digits of every script. */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\p{M}\u0640]/gu, '') // combining marks (incl. Arabic harakat) and tatweel
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Percent (0-100) of the target's words that appear in the spoken transcript. */
export function spokenMatchPercent(target: string, transcript: string): number | null {
  const words = normalizeForMatch(target).split(' ').filter(Boolean)
  if (words.length === 0) return null
  const spoken = normalizeForMatch(transcript)
  if (spoken === '') return 0
  const matched = words.filter((w) => spoken.includes(w))
  return Math.round((matched.length / words.length) * 100)
}
