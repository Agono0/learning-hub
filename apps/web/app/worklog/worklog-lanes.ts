/**
 * Lane manifest for the worklog route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/worklog` route, and the list below is derived from its files rather than guessed: every
 * `t('k')` they call resolves through one of these lanes, through the eager core the shell paints
 * with (`EAGER_LANE_TAGS`), or through the legacy catalog. A key outside all three renders as the
 * key itself, in English as well as Arabic, because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 *
 * `tasks-panels` and `u1-duration-units` are on the list because the route paints the task summary
 * table (S3-46, `src/components/tasks/TaskSummaryTable.tsx`): its captions and column headers are
 * `taskspanels.*` and its durations are `unit.duration.*`. The table's own surface carries those
 * lanes for the files that live there; a route that renders the table needs them in its own list,
 * because that list is the only one its `ensureLanes` reads.
 */
export const APP_WORKLOG_LANES = [
  'failure-what',
  's3-worklog',
  'tasks-panels',
  'u1-duration-units',
] as const
