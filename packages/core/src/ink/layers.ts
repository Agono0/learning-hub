/**
 * The fixed layer stack of a page (spec 18/21 LYR-001).
 *
 * A page stacks in one order and nobody breaks it: the page template at the bottom, then a background
 * image, then images, then highlights, then ink, then the page's typed text. Reordering objects inside
 * one kind is a separate rule this module does not carry; what it carries is the order itself: the rank
 * of a kind, the z a kind is drawn at, and the per-kind counts the layer panel lists.
 *
 * The reader draws three of these layers itself, so the order is not decoration there. A highlight is
 * under the handwriting that covers it, so the words a reader marked stay readable under the stroke
 * (LYR-001 rule 2), and the page's words are above the ink, so a scribble never hides what the reader
 * came to read (LYR-001 rule 3).
 *
 * Pure: no DOM, no clock.
 */

/**
 * Bottom to top. Fixed in code rather than stored per page, so every device and every export stack the
 * same page (LYR-001 rules 1 and 5).
 */
export const LAYER_KINDS = [
  'template',
  'background',
  'images',
  'highlights',
  'ink',
  'text',
] as const

export type LayerKind = (typeof LAYER_KINDS)[number]

/** Gap between two kinds: wide enough that an object's own z orders it inside its kind only. */
export const LAYER_Z_STEP = 1000

const RANK = new Map<LayerKind, number>(LAYER_KINDS.map((kind, index) => [kind, index]))

/** Where a kind sits in the stack: 0 is the page template, 5 is the typed text. */
export function layerRank(kind: LayerKind): number {
  return RANK.get(kind) ?? 0
}

/** The z-index a kind is drawn at, so an object inside the kind can sit between two bounds. */
export function layerZ(kind: LayerKind): number {
  return layerRank(kind) * LAYER_Z_STEP
}

/** One row of the layer panel: a kind and how many objects of it the page holds. */
export interface LayerRow {
  kind: LayerKind
  count: number
}

/** The minimum a page object needs for the panel to count it. */
export interface LayeredObject {
  kind: LayerKind
}

/**
 * The panel's rows, top of the stack first, one per kind even when the kind is empty, because the panel
 * lists counts per kind and not every object (LYR-001 rule 7). A kind with nothing in it is a row with a
 * zero, never a missing row: the stack is the same on every page.
 */
export function layerRows(objects: readonly LayeredObject[]): LayerRow[] {
  const counts = new Map<LayerKind, number>()
  for (const kind of LAYER_KINDS) counts.set(kind, 0)
  for (const object of objects) counts.set(object.kind, (counts.get(object.kind) ?? 0) + 1)
  return [...LAYER_KINDS].reverse().map((kind) => ({ kind, count: counts.get(kind) ?? 0 }))
}

/**
 * True when the page holds nothing but its template, which is the one case the panel states in a line
 * instead of drawing six empty rows (LYR-001 rule 6).
 */
export function onlyTemplate(rows: readonly LayerRow[]): boolean {
  return rows.every((row) => row.kind === 'template' || row.count === 0)
}
