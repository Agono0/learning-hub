/**
 * Message keys owned by lane L4c for exporting a set of shared-search results (spec 09 COL-432).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The header lines are file content, not chrome: they are the only thing that tells a reader a week
 * later what the file answers, so every format carries them and every one of them is translated.
 */
export const en: Record<string, string> = {
  'collab.search.export.title': 'Search results',
  'collab.search.export.query': 'Query: {query}',
  'collab.search.export.filters': 'Filters: {filters}',
  'collab.search.export.no-filters': 'Filters: none',
  'collab.search.export.rows': 'Rows: {count}',
  'collab.search.export.left-out':
    '{count} more rows are not in this file because you cannot open them.',
  'collab.search.export.too-many':
    'This set has {count} rows and the export stops at {cap}. Narrow the search and export again.',
  'collab.search.export.empty': 'Nothing in this set can be exported.',
  'collab.search.export.bad-format': 'That export format is not available.',
  'collab.search.export.action': 'Export results',
  'collab.search.export.format.markdown': 'Markdown',
  'collab.search.export.format.json': 'JSON',
  'collab.search.export.format.html': 'HTML',
  'collab.search.export.format.pdf': 'PDF',
}
