/**
 * Where a design lives in the DOM (spec MKT-003, MKT-105).
 *
 * One attribute carries the active design: `data-design` on `<html>`, next to
 * the existing `data-theme` palette attribute. The generated stylesheet is
 * scoped by that attribute, so switching designs is an attribute write and
 * reverting is a removal — no re-render, no flash, and a broken design can
 * always be escaped by deleting the element (MKT-003 rule 4).
 */

/** The `<style>` element the app creates and removes. */
export const DESIGN_STYLE_ELEMENT_ID = 'lh-design'

/** The attribute that scopes a design. */
export const DESIGN_ATTRIBUTE = 'data-design'

/** Local storage key for the active design id (per device, MKT-011.3). */
export const ACTIVE_DESIGN_STORAGE_KEY = 'lh-design-active'

/** Query parameter that forces the default design, even if a broken one is active. */
export const DESIGN_RESET_PARAM = 'theme'

/** Value of `?theme=` that resets to the built-in palette. */
export const DESIGN_RESET_VALUE = 'reset'

/**
 * A design id safe to interpolate into a selector. Ids are validated by the
 * schema already; this is defence in depth for stored data that predates a
 * validation change.
 */
export function sanitizeDesignId(id: string): string {
  return id.replace(/[^a-z0-9-]/gi, '').slice(0, 64)
}

/** `[data-design="calm"]` for a validated id. */
export function designSelector(id: string): string {
  return `[${DESIGN_ATTRIBUTE}="${sanitizeDesignId(id)}"]`
}

/** True when the current URL asks for the built-in palette (panic revert). */
export function isDesignResetRequested(search: string): boolean {
  const value = new URLSearchParams(search).get(DESIGN_RESET_PARAM)
  return value === DESIGN_RESET_VALUE
}
