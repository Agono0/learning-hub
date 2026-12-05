/**
 * Drag and drop planning for the page tree (spec 04 PGS-002 rules 1 and 2). Pure: the tree asks
 * what a drop would do, draws the indicator or the refusal, and only then calls the move route.
 *
 * Drop onto a row nests (`inside`), drop on a row edge reorders (`before` or `after`). Dropping into
 * the dragged page's own subtree is refused, nesting deeper than MAX_PAGE_DEPTH is refused, and a
 * locked destination is refused. The server runs the same checks, so a stale client cannot bypass
 * them; this only lets the UI refuse before the request.
 */
import { assertPageDestination, pageChildren } from './tree'
import { PageError, type PageMap } from './types'

export type DropZone = 'before' | 'inside' | 'after'
export type DropRefusal = 'missing' | 'self' | 'descendant' | 'depth' | 'locked' | 'workspace'

export type DropPlan =
  { ok: true; parentId: string | null; index: number } | { ok: false; reason: DropRefusal }

/** Splits a row into edge and middle bands from the pointer offset (0 at top, 1 at bottom). */
export function dropZoneAt(offset: number): DropZone {
  if (offset < 0.25) return 'before'
  if (offset > 0.75) return 'after'
  return 'inside'
}

export function planTreeDrop(
  pages: PageMap,
  dragId: string,
  targetId: string,
  zone: DropZone,
  workspaceId: string,
): DropPlan {
  const drag = pages.get(dragId),
    target = pages.get(targetId)
  if (!drag || !target || drag.deletedAt !== null || target.deletedAt !== null)
    return { ok: false, reason: 'missing' }
  if (drag.workspaceId !== workspaceId || target.workspaceId !== workspaceId)
    return { ok: false, reason: 'workspace' }
  if (dragId === targetId) return { ok: false, reason: 'self' }
  const parentId = zone === 'inside' ? target.id : target.parentId
  let index: number
  if (zone === 'inside') {
    index = pageChildren(pages, workspaceId, target.id).filter((p) => p.id !== dragId).length
  } else {
    const siblings = pageChildren(pages, workspaceId, target.parentId).filter(
      (p) => p.id !== dragId,
    )
    const at = siblings.findIndex((p) => p.id === targetId)
    index = zone === 'before' ? at : at + 1
  }
  try {
    assertPageDestination(pages, dragId, workspaceId, parentId)
  } catch (error) {
    if (error instanceof PageError) {
      if (error.code === 'cycle') return { ok: false, reason: 'descendant' }
      if (error.code === 'depth_limit') return { ok: false, reason: 'depth' }
      if (error.code === 'locked') return { ok: false, reason: 'locked' }
      return { ok: false, reason: 'missing' }
    }
    throw error
  }
  // A drop that leaves the page exactly where it is is not a move.
  const current = pageChildren(pages, workspaceId, drag.parentId)
  if (drag.parentId === parentId && current.findIndex((p) => p.id === dragId) === index)
    return { ok: false, reason: 'self' }
  return { ok: true, parentId, index }
}
