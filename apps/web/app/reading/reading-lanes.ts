/**
 * Lane manifest for the reading route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/reading` route tree: the reader, book, highlights, lists, split, pen, studio and welcome, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_READING_LANES = [
  'a16-destructive',
  'failure-what',
  'l18-review-mode',
  'l6-learning-capture',
  'l6-reading-literals',
  'l6-reading-sq3r',
  'l6d-reading-studio',
  'l6m-multidoc',
  'l6u-reading-lists',
  's5-reading-pen',
  's5-reading-welcome',
  's5-rv5y-reading',
] as const
