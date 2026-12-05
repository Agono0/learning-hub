/**
 * Message keys owned by lane L4c for asking the assistant about a result set (spec 09 COL-433).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.ask.action': 'Ask about these results',
  'collab.search.ask.footer': 'Read: {pages}',
  'collab.search.ask.nothing-readable':
    'None of these results is a page you can open, so there is nothing to answer from. Open one you can read, or search again.',
  'collab.search.ask.left-workspace':
    'You are no longer a member of this workspace, so its results cannot be used for an answer.',
}
