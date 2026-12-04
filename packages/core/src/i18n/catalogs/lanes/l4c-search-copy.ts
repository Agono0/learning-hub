/**
 * Message keys owned by lane L4c for copying out of a search result (spec 09 COL-431).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.copy.snippet': 'Copied the snippet, with the page title and author.',
  'collab.search.copy.page': 'Copied the current version of the page.',
  'collab.search.copy.gone': 'This page is gone, so there is nothing to copy.',
  'collab.search.copy.not-readable': 'You do not have access to this page.',
  'collab.search.copy.no-copy':
    'An owner has turned off copying this page. You can still copy a search snippet.',
  'collab.search.copy.not-current': 'That is an older version. Copy the current one instead.',
  'collab.search.copy.workspace-line': 'From {workspace}',
  'collab.search.copy.no-copy-setting': 'Let people copy this page',
}
