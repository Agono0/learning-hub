/**
 * Pronunciation for a single word (spec 18.39 LKP-003). The OS voice speaks it; nothing is recorded or stored.
 */

import { languageOf } from './lookup'

export type SpeakPlan =
  | { kind: 'speak'; text: string; lang: string; rate: number; shortcut: string }
  | { kind: 'unavailable'; lang: string; key: string }

/** Rule 3: the reader's speech rate, kept inside the range a voice can actually honor. */
export function speechRate(setting: number): number {
  if (!Number.isFinite(setting)) return 1
  return Math.min(2, Math.max(0.5, setting))
}

/**
 * Rules 1, 2, 4 and 5: a voice for the text's language or a named failure, the reader's rate, and no audio in the
 * result at all, because nothing is stored.
 */
export function planSpeak(
  word: string,
  input: { voices: readonly { lang: string }[]; rate: number },
): SpeakPlan {
  const lang = languageOf(word)
  const base = lang.split('-')[0]
  const hasVoice = input.voices.some((v) => v.lang === lang || v.lang.split('-')[0] === base)
  if (!hasVoice) return { kind: 'unavailable', lang, key: 'l6z.speak.noVoice' }
  // Rule 6: the same shortcut everywhere, so the reader learns it once.
  return { kind: 'speak', text: word, lang, rate: speechRate(input.rate), shortcut: 'Alt+P' }
}
