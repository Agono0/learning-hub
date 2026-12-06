/**
 * Lane manifest for the debate route surface: the English catalog lanes it renders.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const APP_DEBATE_LANES = ['failure-what', 'l47-debate-page'] as const
