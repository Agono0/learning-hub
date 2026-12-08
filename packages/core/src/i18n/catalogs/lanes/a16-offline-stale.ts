/**
 * HELD COPY, no surface: the stale-data surface that rendered these four keys was removed, and the
 * registration in `apps/web/src/platform/platform-lane-catalogs.ts` went with it (#a16-offline-stale
 * orphan). The lane file stays because these strings are the only copy of a product requirement that
 * may come back - spec 16.15, "stale data is marked, never hidden" - and retranslating them later
 * costs more than keeping them. Nothing renders them today: a census that finds this file orphaned
 * has found a deliberate orphan, not a bug.
 */
/**
 * Message keys owned by spec 16.15 ODN-008 (stale data is marked, never hidden). Add this lane's keys
 * here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * `{when}` is a relative phrase built by `Intl.RelativeTimeFormat` in the reader's language
 * ("2 hours ago"), so the sentence around it stays a catalog string and the relative words stay
 * correct for every locale we ship.
 */
export const en: Record<string, string> = {
  'offline.stale.updated': 'Updated {when}',
  'offline.stale.updatedStrong': 'Updated {when}. Refresh when you can.',
  'offline.stale.count': '{count} · cached',
  'offline.stale.copy': 'Downloaded copy, saved {date}',
}
