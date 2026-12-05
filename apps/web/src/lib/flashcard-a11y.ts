/**
 * Flashcard flip wording and language (spec 16.75 FSR-001).
 *
 * The card announced its faces well but had no real control: the whole region was a click target
 * with a Space hint, so a screen reader user met a region and not a button, and the button that
 * should say "Show answer" did not exist. The faces also carried no language, so Arabic card text
 * was read with the page voice.
 */

/** Right-to-left scripts the app ships content for. */
const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi'])

/** "Show answer" on the question face, "Show question" on the answer face. */
export function flipButtonLabel(isFlipped: boolean): string {
  return isFlipped ? 'Show question' : 'Show answer'
}

export interface LangAttributes {
  lang?: string
  dir?: 'rtl' | 'ltr'
}

/**
 * `lang` plus a matching `dir` for a card's own language, so a screen reader switches voice at the
 * face instead of reading Arabic with the interface voice. An empty or missing language adds no
 * attributes, which keeps the card in the page language.
 */
export function cardLangAttributes(lang: string | undefined): LangAttributes {
  const code = (lang ?? '').trim().toLowerCase()
  if (code === '') return {}
  const base = code.split('-')[0] ?? code
  return { lang: code, dir: RTL_LANGUAGES.has(base) ? 'rtl' : 'ltr' }
}
