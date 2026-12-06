/**
 * Message keys owned by lane 6y for the document shelf (spec 18.66 SHL-001 to SHL-007).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6y.shelf.results':
    '{count, plural, zero {no results} one {# result} two {# results} few {# results} many {# results} other {# results}}',
  'l6y.shelf.progress': '{percent}% read',
  'l6y.shelf.deleteWarning':
    'Remove {count, plural, zero {no documents} one {# document} two {# documents} few {# documents} many {# documents} other {# documents}} ({bytes} bytes)? {annotations, plural, zero {no notes} one {# note} two {# notes} few {# notes} many {# notes} other {# notes}} are kept for 30 days.',
  'l6y.shelf.duplicates':
    '{count, plural, zero {no copies} one {# copy} two {# copies} few {# copies} many {# copies} other {# copies}} of the same file, {annotations, plural, zero {no notes} one {# note} two {# notes} few {# notes} many {# notes} other {# notes}} between them.',
  'l6y.shelf.unknownAuthor': 'Unknown author',
  'l6y.shelf.noMatches': 'No matches for {query}',
}
