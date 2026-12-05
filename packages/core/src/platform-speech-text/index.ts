/**
 * @file index.ts
 * @description Script-aware speech language detection (spec 25, PLAT-966).
 *
 * Pure and synchronous, no I/O. Detection counts characters by Unicode range, the majority script
 * wins, and the result maps to a concrete BCP-47 tag (rules 1-2). Latin or empty text returns the
 * caller's fallback. One table serves synthesis voice choice and spoken-answer scoring, so the two
 * cannot disagree about a card's language (rule 5).
 */

export const SPEECH_FALLBACK_LANG = 'en-US'

/** Script key to the tag spoken and scored with (rule 2). */
export const SPEECH_SCRIPT_TAGS = {
  ar: 'ar',
  he: 'he-IL',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  ru: 'ru-RU',
  hi: 'hi-IN',
} as const

export type SpeechScriptKey = keyof typeof SPEECH_SCRIPT_TAGS
export type SpeechScript = SpeechScriptKey | 'latin'

/** The ranges, in one place; a range without a tag (or the reverse) is a bug (rules 1, 4). */
export const SPEECH_SCRIPT_RANGES: ReadonlyArray<{
  script: SpeechScript
  from: number
  to: number
}> = [
  { script: 'ar', from: 0x0600, to: 0x06ff },
  { script: 'ar', from: 0x0750, to: 0x077f },
  { script: 'ar', from: 0xfb50, to: 0xfdff },
  { script: 'ar', from: 0xfe70, to: 0xfeff },
  { script: 'he', from: 0x0590, to: 0x05ff },
  { script: 'ja', from: 0x3040, to: 0x30ff },
  { script: 'zh', from: 0x4e00, to: 0x9fff },
  { script: 'ko', from: 0xac00, to: 0xd7af },
  { script: 'ru', from: 0x0400, to: 0x04ff },
  { script: 'hi', from: 0x0900, to: 0x097f },
  { script: 'latin', from: 0x41, to: 0x5a },
  { script: 'latin', from: 0x61, to: 0x7a },
]

/** The script one code point belongs to, or null when it counts toward nothing. */
export function scriptOf(codePoint: number): SpeechScript | null {
  for (const range of SPEECH_SCRIPT_RANGES) {
    if (codePoint >= range.from && codePoint <= range.to) return range.script
  }
  return null
}

export type ScriptCounts = Record<SpeechScript, number>

export function countScripts(text: string): ScriptCounts {
  const counts: ScriptCounts = { ar: 0, he: 0, ja: 0, zh: 0, ko: 0, ru: 0, hi: 0, latin: 0 }
  for (const character of text) {
    const script = scriptOf(character.codePointAt(0) ?? 0)
    if (script) counts[script] += 1
  }
  return counts
}

/**
 * The tag a card is spoken and scored with (rules 1-3). Majority vote over the whole text, so a
 * mostly Arabic card with an English term inside still speaks Arabic; Latin ties fall back, and
 * empty or Latin-only text returns the fallback.
 */
export function detectSpeechLang(text: string, fallback: string = SPEECH_FALLBACK_LANG): string {
  const counts = countScripts(text)
  let best: SpeechScriptKey | null = null
  let bestCount = counts.latin
  for (const key of Object.keys(SPEECH_SCRIPT_TAGS) as SpeechScriptKey[]) {
    if (counts[key] > bestCount) {
      best = key
      bestCount = counts[key]
    }
  }
  return best ? SPEECH_SCRIPT_TAGS[best] : fallback
}

/** Synthesis and scoring both call this, so they never disagree about one card (rule 5). */
export function languageForCard(text: string, fallback: string = SPEECH_FALLBACK_LANG): string {
  return detectSpeechLang(text, fallback)
}
