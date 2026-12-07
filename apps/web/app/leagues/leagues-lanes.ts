/**
 * Lane manifest for the leagues route surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the `/leagues` route; the list is derived from its files by
 * `scripts/gen-surface-manifests.mjs`, and `npm run check:surface-lanes` fails a call site whose key
 * is in a lane this list does not name.
 */
export const APP_LEAGUES_LANES = ['failure-what', 'l9-leagues-actions', 'l9-leagues-page'] as const
