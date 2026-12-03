/**
 * Shared text, kept exactly as it arrived (spec 17.03, SHR-006).
 *
 * The only normalisation is line endings, because a CRLF from another app renders as a broken line
 * in our editor and nothing else in the text is ours to change: diacritics and tatweel are part of
 * the words, direction runs are re-rendered by the bidi rules rather than rewritten, and a url at the
 * end of a sentence stays part of the text instead of being pulled out of it.
 */

/** Convert CRLF and CR to LF. Nothing else changes: no NFC, no whitespace collapse, no trimming. */
export function normaliseSharedText(raw: string): string {
  return raw.replace(/\r\n?/g, '\n')
}

/** True when the text still carries its diacritics and tatweel, which is what "preserved" means. */
export function keepsMarks(text: string): boolean {
  return /[\u064B-\u0652\u0670\u0640]/.test(text)
}

/** True when the text mixes Arabic and Latin letters, so the renderer has to follow the runs. */
export function mixesDirection(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text) && /[A-Za-z]/.test(text)
}

/**
 * A trailing url stays in the text (rule 4). The link is not extracted, and the caller is told the
 * text was kept whole so it does not also create a link item.
 */
export function trailingUrlStays(raw: string): { text: string; extractedUrl: null } {
  return { text: normaliseSharedText(raw), extractedUrl: null }
}

/** Byte for byte comparison used by the five shared fixtures (rule 5). */
export function sameSharedText(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a.charCodeAt(i) !== b.charCodeAt(i)) return false
  }
  return true
}
