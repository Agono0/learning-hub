/**
 * Numerals and punctuation in mixed text (spec 09 COL-1213). Digits are stored exactly as typed,
 * Latin or Arabic Indic; the display may show them in the member's chosen style without touching
 * the stored text, and search matches both styles. Trailing punctuation stays at the logical end,
 * and parentheses and quotes mirror inside an rtl run.
 */
export type DigitStyle = 'latin' | 'arabic'

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
const EASTERN_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹'

/** The stored text, unchanged: whatever style the member typed is what is kept. */
export function digitsAsTyped(text: string): string {
  return text
}

/** A search key with every digit style folded to Latin, so both styles match. */
export function normalizeDigits(text: string): string {
  let out = ''
  for (const character of text) {
    const arabic = ARABIC_INDIC.indexOf(character)
    if (arabic >= 0) {
      out += String(arabic)
      continue
    }
    const eastern = EASTERN_ARABIC_INDIC.indexOf(character)
    out += eastern >= 0 ? String(eastern) : character
  }
  return out
}

/** Search compares folded digits, so "٣" finds "3" and the other way round. */
export function searchMatches(query: string, text: string): boolean {
  const needle = normalizeDigits(query).trim().toLowerCase()
  if (needle.length === 0) return false
  return normalizeDigits(text).toLowerCase().includes(needle)
}

/** The display style, applied to what is shown and never to what is stored. */
export function displayDigits(text: string, style: DigitStyle): string {
  if (style === 'latin') return normalizeDigits(text)
  let out = ''
  for (const character of normalizeDigits(text)) {
    out += /\d/.test(character) ? ARABIC_INDIC[Number(character)] : character
  }
  return out
}

/** Trailing punctuation belongs to the logical end of the text, wherever it is drawn. */
export function trailingPunctuation(text: string): { body: string; trailing: string } {
  const match = /([\p{P}\s]+)$/u.exec(text)
  if (!match) return { body: text, trailing: '' }
  return { body: text.slice(0, text.length - match[1].length), trailing: match[1] }
}

const MIRRORS: Record<string, string> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
  '\u00AB': '\u00BB',
  '\u00BB': '\u00AB',
}

/** Inside an rtl run the brackets and quotes mirror, so a pair still reads as a pair. */
export function mirrorPunctuation(text: string, direction: 'ltr' | 'rtl'): string {
  if (direction === 'ltr') return text
  let out = ''
  for (const character of text) out += MIRRORS[character] ?? character
  return out
}
