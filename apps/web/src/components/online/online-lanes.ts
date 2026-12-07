/**
 * Lane manifest for the online components surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the Community Library panels (`LibraryPanels.tsx`), and the list below is derived from its
 * files rather than guessed: every `t('k')` they call resolves through one of these lanes, through
 * the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the legacy catalog.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 */
export const COMPONENT_ONLINE_LANES = [
  'failure-what',
  'online-hub',
  's4-english-leftovers',
] as const
