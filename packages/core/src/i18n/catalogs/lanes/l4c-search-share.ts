/**
 * Message keys owned by lane L4c for sharing one search result (spec 09 COL-434).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.share.action': 'Share this result',
  'collab.search.share.open': 'Opened at the shared result.',
  'collab.search.share.gone': 'The page this link pointed at is gone.',
  'collab.search.share.needs-access':
    'This result is in {workspace}, and you do not have access to that page yet.',
  'collab.search.share.opened': 'They opened it.',
  'collab.search.share.sender-blocked': '{name} could not open the result you shared.',
  'collab.search.share.sender-gone': '{name} could not open it: the page is gone.',
}
