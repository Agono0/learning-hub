/**
 * A page too heavy to draw smoothly (spec 18/20 IRQ-007).
 *
 * The reader hands a page's ink to an interactive pad. Past a few thousand strokes that pad is the
 * slowest thing on the screen, and a reader who came to read pays for it on every page turn. A heavy
 * page is therefore drawn as the still picture the pad itself exports, with one line saying so, and the
 * line goes away by itself on the next page, because the answer is about the page in front of the
 * reader and not a mode anybody switches off (IRQ-007 rule 4).
 *
 * Only what the reader can decide without the pad's viewport lives here: the stroke count. Culling strokes
 * to the visible area, the tile cache, and the reduced-resolution background of rule 3 are the pad's render
 * loop and the reader draws no background image at all, so those parts are not built here; the spec entry
 * says so.
 */

/** A page with more strokes than this is drawn as a picture while it is open. */
export const HEAVY_PAGE_STROKES = 2000

/** True when this page is heavy enough that the still drawing is the better page. */
export function pageIsHeavy(strokeCount: number): boolean {
  if (!Number.isFinite(strokeCount) || strokeCount < 0) return false
  return strokeCount > HEAVY_PAGE_STROKES
}
