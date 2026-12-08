/**
 * Lane manifest for the settings surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the settings panels: appearance, devices, Arabic font, contrast and audience, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const COMPONENT_SETTINGS_LANES = [
  'a16-discover',
  'a16-settings-state',
  'a16-watched-folders',
  'a7-history-settings',
  'failure-what',
  'history-cap-S6-X',
  'l11b-calendar-feed',
  'l12-asset-credits',
  'l3-designer-settings',
  'l5-owner-auth',
  'l7-forms-export',
  'm1-state-messages',
  's39-settings-states',
  's6a-settings',
  'sync-queue',
] as const
