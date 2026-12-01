/**
 * ARE-066: the tashkeel toggle for passages. A learner can show a passage with full diacritics, none,
 * or the author's original, where the content carries them (spec 24.5).
 */
export type TashkeelMode = 'full' | 'none' | 'author'

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g

/** Rule: removing diacritics never touches the letters themselves. */
export function stripTashkeel(text: string): string {
  return text.replace(MARKS, '')
}

/** Rule: the author's original is what is stored, so the toggle is a view and not an edit. */
export function applyTashkeel(
  stored: string,
  mode: TashkeelMode,
): { text: string; edited: false; available: boolean } {
  const hasMarks = MARKS.test(stored)
  MARKS.lastIndex = 0
  if (mode === 'author' || mode === 'full') {
    return { text: stored, edited: false, available: true }
  }
  return { text: stripTashkeel(stored), edited: false, available: hasMarks }
}
