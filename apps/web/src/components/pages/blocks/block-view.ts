import type { Block } from '@learning-hub/core/blocks/index'
import type { BlockOp } from '@/lib/blocks-api'

/**
 * Pure view rules for the block surface: which rows show, how deep they sit, what a numbered row
 * counts as, where a drop lands and which rows a selection covers. No DOM, so each is tested alone.
 */

const byId = (blocks: readonly Block[]) => new Map(blocks.map((b) => [b.id, b]))

/** How many ancestors a block has among the given live blocks. */
export function depthOf(live: readonly Block[], id: string): number {
  const map = byId(live)
  let depth = 0
  let cursor = map.get(id)
  while (cursor && cursor.parentId !== null && cursor.parentId !== undefined) {
    cursor = map.get(cursor.parentId)
    if (cursor) depth += 1
    if (depth > 64) break
  }
  return depth
}

/** The rows that show: everything under a closed toggle is hidden, the toggle itself stays. */
export function visibleBlocks(live: readonly Block[]): Block[] {
  const map = byId(live)
  const hidden = (block: Block): boolean => {
    let parentId = block.parentId ?? null
    let guard = 0
    while (parentId !== null && guard++ < 64) {
      const parent = map.get(parentId)
      if (!parent) return false
      if (parent.type === 'toggle' && (parent.props as { open?: boolean }).open !== true) {
        return true
      }
      parentId = parent.parentId ?? null
    }
    return false
  }
  return live.filter((b) => !hidden(b))
}

/** The number each numbered row shows: it counts the run of numbered siblings above it. */
export function numberFor(live: readonly Block[]): Map<string, number> {
  const out = new Map<string, number>()
  const parents = new Set(live.map((b) => b.parentId ?? null))
  for (const parentId of parents) {
    let n = 0
    for (const block of siblingsOf(live, parentId)) {
      if (block.type === 'numbered_list_item') {
        n += 1
        out.set(block.id, n)
      } else n = 0
    }
  }
  return out
}

function siblingsOf(live: readonly Block[], parentId: string | null): Block[] {
  return live
    .filter((b) => (b.parentId ?? null) === parentId)
    .sort((a, b) => (a.position < b.position ? -1 : 1))
}

function inSubtree(live: readonly Block[], rootId: string, id: string): boolean {
  const map = byId(live)
  let cursor: string | null = id
  let guard = 0
  while (cursor !== null && guard++ < 64) {
    if (cursor === rootId) return true
    cursor = map.get(cursor)?.parentId ?? null
  }
  return false
}

/**
 * The move a drop makes: the dragged block lands before or after the row it is dropped on, as that
 * row's sibling. Dropping on itself or inside its own subtree does nothing.
 */
export function dropOps(
  live: readonly Block[],
  dragId: string,
  targetId: string,
  place: 'before' | 'after',
): BlockOp[] {
  const dragged = live.find((b) => b.id === dragId)
  const target = live.find((b) => b.id === targetId)
  if (!dragged || !target || inSubtree(live, dragId, targetId)) return []
  const parentId = target.parentId ?? null
  const siblings = siblingsOf(live, parentId)
  let index = siblings.findIndex((b) => b.id === targetId) + (place === 'after' ? 1 : 0)
  const from = siblings.findIndex((b) => b.id === dragId)
  // The index counts the siblings without the dragged block, so a block moving down loses one.
  if (from >= 0 && from < index) index -= 1
  if ((dragged.parentId ?? null) === parentId && from === index) return []
  return [{ kind: 'move', id: dragId, parentId, index }]
}

/** Where a pointer over a row means: the top half drops before it, the bottom half after. */
export function dropPlace(offsetY: number, height: number): 'before' | 'after' {
  return offsetY < height / 2 ? 'before' : 'after'
}

/** A copy of the block right after it, same type, props and words, without its children. */
export function duplicateOps(live: readonly Block[], id: string): BlockOp[] {
  const block = live.find((b) => b.id === id)
  if (!block) return []
  const parentId = block.parentId ?? null
  return [
    {
      kind: 'insert',
      parentId,
      index: siblingsOf(live, parentId).findIndex((b) => b.id === id) + 1,
      type: block.type,
      props: block.props,
      text: block.text as { t: string }[],
    },
  ]
}

/** The ids from anchor to target in row order, both included: a click, then a Shift click. */
export function rangeBetween(rows: readonly Block[], anchorId: string, targetId: string): string[] {
  const a = rows.findIndex((b) => b.id === anchorId)
  const t = rows.findIndex((b) => b.id === targetId)
  if (a < 0 || t < 0) return []
  const [from, to] = a <= t ? [a, t] : [t, a]
  return rows.slice(from, to + 1).map((b) => b.id)
}

/** Delete operations for a selection. A selected block's children go with it, so they are not sent twice. */
export function deleteSelectionOps(live: readonly Block[], ids: readonly string[]): BlockOp[] {
  const set = new Set(ids)
  return ids
    .filter((id) => {
      let parentId = live.find((b) => b.id === id)?.parentId ?? null
      let guard = 0
      while (parentId !== null && guard++ < 64) {
        if (set.has(parentId)) return false
        parentId = live.find((b) => b.id === parentId)?.parentId ?? null
      }
      return live.some((b) => b.id === id)
    })
    .map((id) => ({ kind: 'delete' as const, id }))
}
