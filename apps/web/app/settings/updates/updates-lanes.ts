/**
 * The English lanes `/settings/updates` paints, and nothing else.
 *
 * The update panel's own copy (`settingsUpdates.*`) and the release readiness panel's
 * (`release.*`). Everything else the route needs - navigation, route titles, announcements - is in
 * the eager core, which is always loaded.
 *
 * A manifest here is what tells `useAppTranslator` not to fall back to every lane: the page passes
 * this list to `ensureLanes` and a catalog view to the hook, so the route fetches these two lanes
 * instead of all 331. `check:surface-lanes` reads this file, so a key the page or the panels paint
 * from any other lane fails the gate rather than rendering as a dotted key.
 */
export const UPDATES_LANES = ['settings-updates', 'release-readiness'] as const
