/**
 * Lane manifest for the focus route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is `/focus`: the standard screen, the max-focus screen and the goal/handoff panels, and the list
 * below is derived from its files rather than guessed: every `t('k')` they call resolves through one
 * of these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `foc-phone` and `foc-block-start` are reached through this route's local `tShared` alias, which
 * the scan cannot see (it reads `t('key')` literals). They are listed because the surface paints
 * them: a lane it paints is a lane it carries, whatever the call site is spelled like.
 *
 * It exists so this route can carry `a18-route-motivation` (the "Mark done" button in the reset
 * steps) without adding that lane to `apps/web/app/shell-lanes.ts`, which every route in the app
 * carries. A lane added to the shell manifest is a cost paid on all routes for one route's word;
 * a manifest here keeps the blast radius at `/focus`, and keeps the shape the same as
 * `app/notes` and `src/components/planner`.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_FOCUS_LANES = [
  'a15-route-focus',
  'a18-route-motivation',
  'a6f-focus-goal',
  'failure-what',
  'foc-block-start',
  'foc-phone',
  'foc-week',
] as const
