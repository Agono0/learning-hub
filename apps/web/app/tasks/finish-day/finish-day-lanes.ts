/**
 * Lane manifest for `/tasks/finish-day`: the lanes this directory's files call keys from.
 *
 * Derived from the files, not guessed: every `t('…')` under this directory resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name;
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction.
 */
export const APP_FINISH_DAY_LANES = ['failure-what', 'finish-day-page'] as const
