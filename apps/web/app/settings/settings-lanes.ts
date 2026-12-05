/**
 * Lane manifest for the settings route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/settings` tree: account, appearance, privacy, security, storage, billing, about and the rest, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_SETTINGS_LANES = [
  'a15-settings-a11y',
  'a16-capture-quick',
  'a16-capture-scan',
  'a16-discover',
  'a16-shared-device',
  'a16b-cognitive-forms',
  'c4-focus-scene',
  'cognitive-prefs-S6-U',
  'editor-mixed-S6-V',
  'failure-what',
  'l11b-calendar-feed',
  'l12-asset-credits',
  'l12-device-discovery',
  'l15-security-settings',
  'l15b-admin-console',
  'l3-designer-settings',
  'l4-sync-collab',
  'l5-security-vault',
  'l8-platform-a11y',
  'l8d-platform',
  'onboarding-tips-S6-G',
  's39-settings-states',
  's56-tokens-removal',
  's6a-settings',
  's6am-surgery-prefs',
  'vlt-epoch',
  'wiring-S6-AE',
] as const
