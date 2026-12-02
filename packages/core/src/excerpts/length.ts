/**
 * Fair use length warning (spec 18.44 QTA-004). A gentle note on export, never advice and never a block.
 */

/** Rule 1: quotes longer than this many words get the note. */
export const FAIR_USE_WORDS = 300

export interface LengthNote {
  /** Rule 2: a note, not an error. Nothing is refused. */
  show: boolean
  words: number
  /** Rule 3: the reader can turn the note off. */
  hidden: boolean
  key: string
  params: Record<string, string>
}

/** Words are whitespace runs, so the same sentence counts the same in Arabic and in English. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

/** Rule 5: this runs on export, so a long quote can be read and edited without a warning mid-reading. */
export function lengthNote(text: string, settings: { hidden?: boolean } = {}): LengthNote {
  const words = countWords(text)
  const over = words > FAIR_USE_WORDS
  return {
    show: over && !settings.hidden,
    words,
    hidden: settings.hidden ?? false,
    key: 'l6x.excerpts.fairUse',
    params: { words: String(words), limit: String(FAIR_USE_WORDS) },
  }
}
