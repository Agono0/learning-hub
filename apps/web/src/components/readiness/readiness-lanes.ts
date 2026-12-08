/**
 * Lane manifest for the readiness surface.
 *
 * The readiness studio, its gauge, its table and its assumptions block painted English literals
 * until this manifest existed: no lane covered the directory, so nothing failed and nothing was
 * measured. `npm run check:surface-lanes` fails a call site whose key is in a lane this list does
 * not name, and `apps/web/tests/surface-lane-manifests.test.ts` fails a lane named here that no
 * file under this directory uses.
 */
export const READINESS_SURFACE_LANES = [
  'l7e-readiness',
]
