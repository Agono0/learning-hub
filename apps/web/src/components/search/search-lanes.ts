/**
 * Lane manifest for the search surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the page find bar and panel, result rows and saved searches, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const COMPONENT_SEARCH_LANES = [
  "l4c-page-find",
  "l4c-saved-search",
  "l4c-search-ask",
  "l4c-search-export",
  "l4c-search-links",
  "l4c-search-results",
  "l4c-search-share",
  "l6-learning-capture",
  "s6b-search-library",
] as const;
