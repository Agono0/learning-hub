/**
 * Footnote rules (spec 05.36, KNW-500 and KNW-501).
 *
 * Presentation lives in `../blocks/footnotes`: that module numbers and renders
 * what a document already contains. This one owns the rules a document has to
 * satisfy before it is rendered, and the rewrite inline footnotes need:
 *
 *  - a label is 1 to 30 characters of letters, digits or hyphen (Arabic letters
 *    included, so an Arabic page can label its own notes);
 *  - an inline footnote `^[text]` creates both the marker and the note;
 *  - a footnote inside code is not a footnote (KNW-500 rule 8);
 *  - a page holds at most 500 footnotes (KNW-501 rule 7).
 */

/** Longest label KNW-500 rule 3 allows. */
export const FOOTNOTE_LABEL_MAX_LENGTH = 30

/** Most footnotes one page may hold, KNW-501 rule 7. */
export const FOOTNOTE_MAX_PER_PAGE = 500

const LABEL_RE = /^[\p{L}\p{Nd}-]+$/u

/**
 * True when `label` is a legal footnote label: 1 to 30 characters, each a
 * letter, a decimal digit or a hyphen. Length counts code points, not UTF-16
 * units, so an Arabic label is measured the way a person reads it.
 */
export function isValidFootnoteLabel(label: string): boolean {
  const points = Array.from(label)
  if (points.length < 1 || points.length > FOOTNOTE_LABEL_MAX_LENGTH) return false
  return LABEL_RE.test(label)
}
