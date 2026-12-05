/**
 * Learning HUB — Shared text normalizer for search (ARB-001).
 *
 * One normalizer serves settings search (SET-002), preset search (AMB-103)
 * and any other user-facing find box. Arabic handling:
 * - strips harakat/diacritics (ً-ْ, ٰ ) so a query without them
 *   matches text that has them;
 * - folds alef variants (أ إ آ ٱ → ا), teh marbuta (ة → ه) and alef maqsura
 *   (ى → ي), the standard search folds for Egyptian/MSA text;
 * - removes tatweel (ـ) used for justification;
 * Latin text is lowercased and stripped of combining marks (NFKD), so
 * "resume" matches "résumé" as well.
 */

/** Arabic diacritics and marks: tanween, harakat, shadda, sukun, superscript alef. */
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u0640]/g
/** Alef variants → bare alef. */
const ALEF_VARIANTS = /[أإآٱ]/g

/** Normalizes a string for search matching in both English and Arabic. */
export function normalizeForSearch(input: string): string {
  let out = input.normalize('NFKD')
  // Drop Latin combining marks after NFKD decomposition.
  out = out.replace(/[̀-ͯ]/g, '')
  out = out.replace(ARABIC_MARKS, '')
  out = out.replace(ALEF_VARIANTS, 'ا')
  out = out.replace(/ة/g, 'ه')
  out = out.replace(/ى/g, 'ي')
  return out.toLowerCase().replace(/\s+/g, ' ').trim()
}
