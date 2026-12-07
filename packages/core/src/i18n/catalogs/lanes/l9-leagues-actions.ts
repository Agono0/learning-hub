/**
 * Message keys owned by the write feedback on /leagues: the points form and the refresh notice.
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'leagues.refresh.failed': 'Saved. The lists could not be refreshed, reload to see the change.',
  'leagues.points.wholeNumbers': 'Enter whole numbers, zero or more.',
  'leagues.points.amountMissing': 'Enter reviews done or focus minutes.',
  'leagues.points.notCredited':
    'No points were added: {handle} is not in this league, or the amount was zero.',
  'leagues.standings.empty': 'No standings yet: this division has no results to rank.',
}
