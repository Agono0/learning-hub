/**
 * Lane manifest for the curriculum route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/curriculum` route. Only its exam mode (the countdown and the timed mock paper) reads the
 * catalog so far; the rest of the page is still literal text.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_CURRICULUM_LANES = ['curriculum-mock', 'failure-what'] as const
