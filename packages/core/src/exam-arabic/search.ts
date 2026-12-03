/**
 * ARE-067: question bank search in Arabic. Search folds the spelling variants a teacher should not
 * have to type: hamza forms, taa marbuta, alef maqsura, tatweel and diacritics (spec 24.5).
 */
/** Rule: fold the variants that are the same word, and keep the letters that change meaning. */
export function foldArabic(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Rule: a query matches when its folded form is contained in the folded question. */
export function searchQuestions(
  questions: readonly { id: string; text: string }[],
  query: string,
): { hits: string[]; foldedQuery: string } {
  const foldedQuery = foldArabic(query)
  if (foldedQuery === '') return { hits: [], foldedQuery }
  return {
    hits: questions.filter((q) => foldArabic(q.text).includes(foldedQuery)).map((q) => q.id),
    foldedQuery,
  }
}
