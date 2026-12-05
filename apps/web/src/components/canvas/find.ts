/**
 * Jump to node (spec 05.46 KNW-592): case-insensitive search over the
 * loaded nodes (rule 7), at most 10 results (rule 3), hidden nodes are
 * never offered (rule 6), and next/previous cycling (rule 4). Selecting
 * a result hands back the viewport that pans and zooms to the node
 * (rule 2); the single flash is a UI concern and is skipped under
 * reduced motion (rule 5).
 */
import { fitRect, type Viewport } from './viewport'

export interface CanvasNodeRef {
  id: string
  text: string
  x: number
  y: number
  width: number
  height: number
  /** Hidden nodes are not offered (rule 6). */
  hidden?: boolean
}

export const FIND_RESULT_CAP = 10

/** Case-insensitive substring match over visible nodes, capped at 10. */
export function findNodes(nodes: readonly CanvasNodeRef[], query: string): CanvasNodeRef[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return []
  return nodes
    .filter((n) => !n.hidden && n.text.toLocaleLowerCase().includes(needle))
    .slice(0, FIND_RESULT_CAP)
}

/** Next/previous cycling through the result list (rule 4). */
export function cycleResult(index: number, count: number, direction: 1 | -1): number {
  if (count === 0) return -1
  return (index + direction + count) % count
}

/** The viewport that pans and zooms to a node (rule 2), with padding. */
export function viewportToNode(
  node: CanvasNodeRef,
  viewport: { width: number; height: number },
): Viewport {
  return fitRect(
    { x: node.x, y: node.y, width: Math.max(1, node.width), height: Math.max(1, node.height) },
    { x: 0, y: 0, width: viewport.width, height: viewport.height },
    120,
  )
}

/** The node flashes once on arrival; reduced motion skips it (rule 5). */
export function flashAllowed(): boolean {
  if (typeof window === 'undefined') return true
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
