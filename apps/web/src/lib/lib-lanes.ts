/**
 * Lane manifest for the shared client helpers: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `src/lib` helpers that return translated strings rather than JSX, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const LIB_HELPER_LANES = [
  'a15-settings-a11y',
  'a16-capture-accessibility',
  'a16-capture-quick',
  'failure-what',
  'interference-page',
  'l10c-studios',
  'l11b-planner-day',
  'l15b-admin-console',
  'l15c-c8-workspace-admin',
  'l2-pages-collab',
  'l2-pages-graph',
  'l3-design-marketplace',
  'l3-designer-settings',
  'l3-page-designer-layout',
  'l4d-p10-collab',
  'l5-owner-auth',
  'l5-security-vault',
  'l7-forms-export',
  'l9b-tutor-attendance',
  'remedial-panel',
  's4-english-leftovers',
  'settings-updates',
  't4-reachability',
  'transport-panel',
  'u1-duration-units',
  'vault-items',
  'vlt-epoch',
] as const
