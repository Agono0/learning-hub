/**
 * Lane manifest for `/tasks`: the lanes this directory's page calls keys from.
 *
 * Derived from the files, not guessed: every `t('…')` under this directory (the page, import, projects and tags) resolves through one of these
 * lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the legacy
 * catalog. The rows and panels the page mounts are their own surface, `src/components/tasks`; `finish-day` has its own manifest.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name;
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction.
 */
export const APP_TASKS_LANES = [
  'failure-what',
  's4-ar-leftovers',
  's4-ar-studios',
  's4-s50',
  't2-plan-sharing',
  'tasks-page',
] as const
