/**
 * Lane manifest for the capture surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the capture studio, mail, queue, settings and template panels, with its intake and inbox subdirectories, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const COMPONENT_CAPTURE_LANES = [
  'a16-capture-accessibility',
  'a16-capture-clipper',
  'a16-capture-ocr',
  'a16-capture-quick',
  'a16-capture-routing',
  'a16-capture-scan',
  'a16-capture-settings',
  'a16-capture-share',
  'a16-capture-storage',
  'a16-capture-templates',
  'a16-conversion-fidelity',
  'a16-watched-folders',
  'c1-capture-intake',
  'cap-consent',
  'cap-i18n',
  'cap-provenance',
  'cap-settings',
  'failure-what',
  'l6-capture-triage-S6',
  'l6-learning-capture',
  'l6c-capture-surfaces',
  's6l-billing-snapshot',
] as const
