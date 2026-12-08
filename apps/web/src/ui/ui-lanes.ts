/**
 * Lane manifest for the shared UI surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the design system under `src/ui`: buttons, dialogs, HUDs, editors and readers, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const UI_SURFACE_LANES = [
  'a11-metacognition',
  'a18-install-affordance',
  'a18b-sw-update',
  'failure-what',
  'l10c-studios',
  'l3-designer-settings',
  'l6-learning-capture',
  'l7-review-flow',
  'lms-feedback',
  'm1-state-messages',
  's4-ar-studios',
  's4-english-leftovers',
  's5-rv5a-textsearch',
  's54-hud-keys',
  's57-hud-keys',
  's58-hud-states',
  's5ink-layers',
  'ui-exercises',
  'ui-kit-telemetry',
] as const
