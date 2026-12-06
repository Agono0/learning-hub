/**
 * Lane manifest for the duels handler surface: the English catalog lanes its files render.
 *
 * A handler carries the lanes it paints instead of the whole English catalog, so a refusal reaches
 * the client as words rather than as a key. This manifest owns every file under this directory; the
 * list is derived from them by `scripts/gen-surface-manifests.mjs`, and
 * `npm run check:surface-lanes` fails a `t()` call site whose key is in a lane this list omits.
 */
export const SOCIAL_DUELS_LANES = ['l9-duels-local'] as const
