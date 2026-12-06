/**
 * Lane manifest for the motivation route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/motivation` route, and the list below is derived from its files rather than guessed:
 * every `t('k')` they call resolves through one of these lanes, through the eager core the shell
 * paints with (`EAGER_LANE_TAGS`), or through the legacy catalog.
 */
export const APP_MOTIVATION_LANES = [
  'a18-route-motivation',
  'failure-what',
  'l6-learning-capture',
  's4-english-leftovers',
  's4-s50',
] as const
