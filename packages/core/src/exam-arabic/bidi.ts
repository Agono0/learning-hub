/**
 * ARE-063 and ARE-064: RTL exam layout and mixed-direction rendering. Direction comes from the exam
 * language, and a run inside a question is isolated so punctuation lands on the right side (spec 24.5).
 */
export type Direction = 'rtl' | 'ltr'

/** Rule: the exam surface follows the exam's language, not the interface locale. */
export function examDirection(examLanguage: 'ar' | 'en'): {
  direction: Direction
  align: 'right' | 'left'
  mirrored: true
} {
  return examLanguage === 'ar'
    ? { direction: 'rtl', align: 'right', mirrored: true }
    : { direction: 'ltr', align: 'left', mirrored: true }
}

/** Rule: a Latin run inside Arabic text is wrapped in an isolate, so the punctuation stays put. */
export function isolateRun(text: string): { text: string; isolated: boolean } {
  const hasLatin = /[A-Za-z]/.test(text)
  const hasArabic = /[\u0600-\u06FF]/.test(text)
  if (!(hasLatin && hasArabic)) return { text, isolated: false }
  return { text: `\u2067${text}\u2069`, isolated: true }
}

/** Rule: the first strong character decides the paragraph direction. */
export function firstStrongDirection(text: string): Direction {
  for (const char of text) {
    // Digits are weak characters: they never decide the paragraph direction.
    if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(char)) continue
    if (/[\u0600-\u06FF]/.test(char)) return 'rtl'
    if (/[A-Za-z]/.test(char)) return 'ltr'
  }
  return 'ltr'
}

/** Rule: a question whose parts mix directions is rendered part by part, never reversed as a whole. */
export function renderParts(parts: readonly { text: string; language: 'ar' | 'en' }[]): {
  parts: { text: string; direction: Direction }[]
  reversed: false
} {
  return {
    parts: parts.map((part) => ({
      text: part.text,
      direction: part.language === 'ar' ? 'rtl' : 'ltr',
    })),
    reversed: false,
  }
}
