/**
 * The text with the bidi isolate marks (U+2066 to U+2069) taken out. The product wraps an
 * interpolated value in them so a number or a Latin name keeps its own direction inside an Arabic
 * sentence. That is right, and a test about wording should compare the words: the marks are
 * invisible, so "3 بطاقات" and "<FSI>3<PDI> بطاقات" read the same to a person.
 */
export function stripIsolates(text: string): string {
  return text.replace(/[\u2066-\u2069]/g, '')
}
