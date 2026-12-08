/**
 * Lane manifest for the app shell: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the shell files at the root of `app/`: `layout.tsx`, `page.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx` and `template.tsx`, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_SHELL_LANES = [
  'a11-weakness-radar',
  'a15-route-focus',
  'a16-destructive',
  'a18-route-motivation',
  'a6f-focus-goal',
  'bulk-share-S6-U',
  'c1-capture-intake',
  'c4-focus-scene',
  'context-variability-page',
  'failure-what',
  'feynman-page',
  'foc-block-start',
  'foc-phone',
  'foc-week',
  'interference-page',
  'l11b-card-reports',
  'l3-designer-settings',
  'l3-page-designer-layout',
  'l6-learning-capture',
  'mindmap-page',
  's4-ar-leftovers',
  's4-ar-studios',
  's4-english-leftovers',
  's4-page-titles',
  's4-s50',
  's6j-product-areas',
  'share-recipient-pages-S52',
  't2-plan-sharing',
  'tasks-panels',
  'tutor-page',
] as const
