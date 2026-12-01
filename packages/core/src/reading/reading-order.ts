/**
 * Reading order for scanned and multi-column pages (spec 18/07 RAX-003).
 *
 * A page's text comes out of extraction in whatever order the file happened to draw it, which on a
 * two-column page is usually wrong. This builds a default order from the blocks' own geometry (top to bottom,
 * then left to right inside a row), lets the reader correct it, and answers the two questions that follow:
 * what a screen reader should say next, and where a highlight's anchor points once the order changed. Pure,
 * so the geometry and the corrections are testable without a page.
 */

export interface TextBlock {
  /** Stable id, so a correction survives re-extraction of the same page. */
  id: string
  text: string
  /** Box in page fractions, 0 to 1 from the top-left of the page. */
  x: number
  y: number
  w: number
  h: number
}

/** Blocks whose tops are within this fraction of the page count as the same row. */
export const ROW_TOLERANCE = 0.02

/**
 * The default order: rows from the top, and inside a row the leftmost first. A block counts as its own row
 * when its top is more than the tolerance below the row above it, which is what keeps two columns apart.
 */
export function defaultReadingOrder(blocks: readonly TextBlock[]): string[] {
  const sorted = [...blocks].sort((a, b) => a.y - b.y || a.x - b.x)
  const rows: TextBlock[][] = []
  for (const block of sorted) {
    const row = rows[rows.length - 1]
    const rowTop = row?.[0]?.y
    if (row && rowTop !== undefined && Math.abs(block.y - rowTop) <= ROW_TOLERANCE) row.push(block)
    else rows.push([block])
  }
  return rows.flatMap((row) => [...row].sort((a, b) => a.x - b.x).map((block) => block.id))
}

/** A correction: move one block to the start or end, or before or after another block. */
export type OrderMove =
  | { id: string; to: 'start' | 'end' }
  | { id: string; before: string }
  | { id: string; after: string }

/** Apply one correction to an order. Unknown ids change nothing, so a stale correction is harmless. */
export function applyOrderMove(order: readonly string[], move: OrderMove): string[] {
  if (!order.includes(move.id)) return [...order]
  const without = order.filter((id) => id !== move.id)
  if ('to' in move) return move.to === 'start' ? [move.id, ...without] : [...without, move.id]
  const anchor = 'before' in move ? move.before : move.after
  const at = without.indexOf(anchor)
  if (at === -1) return [...order]
  const index = 'before' in move ? at : at + 1
  return [...without.slice(0, index), move.id, ...without.slice(index)]
}

/** Apply corrections in the order they were made; later corrections win. */
export function applyOrderMoves(order: readonly string[], moves: readonly OrderMove[]): string[] {
  return moves.reduce((current, move) => applyOrderMove(current, move), [...order])
}

/** The text in the corrected order, which is what a screen reader reads. */
export function orderedText(blocks: readonly TextBlock[], order: readonly string[]): string[] {
  const byId = new Map(blocks.map((block) => [block.id, block]))
  return order.flatMap((id) => {
    const block = byId.get(id)
    return block && block.text.trim() !== '' ? [block.text.trim()] : []
  })
}

/** Where an anchor lands once the order changed: the same block, at its new index. */
export function anchorAfterReorder(
  order: readonly string[],
  anchor: { blockId: string },
): { blockId: string; index: number } | null {
  const index = order.indexOf(anchor.blockId)
  return index === -1 ? null : { blockId: anchor.blockId, index }
}

/**
 * Whether a page needs the order editor at all (RAX-003 rule 3). A page whose blocks run down one column reads
 * the way it is drawn, so there is nothing to correct; a scanned page is offered the editor whatever its
 * geometry, because its order comes from OCR and the reader cannot see the page to judge. Two blocks count as
 * side by side when their vertical bands overlap and their horizontal ones do not.
 */
export function needsOrderEditor(
  blocks: readonly TextBlock[],
  opts: { scanned?: boolean } = {},
): boolean {
  if (opts.scanned === true) return true
  if (blocks.length < 2) return false
  const overlaps = (a: TextBlock, b: TextBlock) => a.y < b.y + b.h && b.y < a.y + a.h
  const beside = (a: TextBlock, b: TextBlock) => a.x + a.w <= b.x || b.x + b.w <= a.x
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      const a = blocks[i]!
      const b = blocks[j]!
      if (overlaps(a, b) && beside(a, b)) return true
    }
  }
  return false
}
