/**
 * Lane manifest for the implementation-intentions route surface: the English catalog lanes it renders.
 *
 * The page header is the only copy this directory paints itself; the studio below it is a shared
 * component with its own lane list (`apps/web/src/components/shared-lanes.ts`). Both resolve
 * through `l48-practice-studios`.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 */
export const APP_IMPLEMENTATION_INTENTIONS_LANES = ['l48-practice-studios'] as const
