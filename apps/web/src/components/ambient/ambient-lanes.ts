/**
 * Lane manifest for the ambient surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the ambient room: scene, background, mixer, face and audio, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const COMPONENT_AMBIENT_LANES = [
  'a6-ambient-blocklist',
  'a6-scene-tasks',
  'failure-what',
  'l11c-ambient-presets',
  'l3-designer-settings',
  'l6-mix-layering-S6-N',
  'l6v-ambient-prefs',
  'l8d-platform',
  't7-ambient-resurface',
] as const
