/**
 * When a text layer stops matching its page (spec 18/15 TLR-008).
 *
 * A rotation or a crop does not invalidate a layer, because the boxes are in page space (rule 1). A
 * replaced or inserted page has no layer and is marked as needing recognition (rule 2), and a file
 * replacement marks every layer stale and says so (rule 3). A stale layer still serves search and
 * says it is stale (rule 4); a rebuild covers only the stale pages (rule 5); and a highlight whose
 * box no longer matches its layer is listed for review rather than moved silently (rule 6).
 */

import type { PageTextLayer, WordBox } from './layer'

export type PageChangeKind = 'rotate' | 'crop' | 'reorder' | 'replace' | 'insert' | 'file-replaced'

/** Rules 1 to 3: which page changes leave a layer matching its page. */
export function invalidatesLayer(change: PageChangeKind): boolean {
  switch (change) {
    case 'rotate':
    case 'crop':
    case 'reorder':
      return false
    case 'replace':
    case 'insert':
    case 'file-replaced':
      return true
  }
}

export interface ChangeInput {
  change: PageChangeKind
  /** The page that changed. Required for every change except a file replacement. */
  pageId?: string
  nowMs: number
}

/**
 * Rules 1 to 3: apply a page change to the layers. A rotation, a crop or a reorder returns them
 * untouched; a replaced or inserted page marks that page stale; a file replacement marks every
 * layer stale, which is the one change that reaches all pages at once.
 */
export function applyChange(layers: readonly PageTextLayer[], input: ChangeInput): PageTextLayer[] {
  if (!invalidatesLayer(input.change)) return [...layers]
  if (input.change === 'file-replaced')
    return layers.map((l) => ({ ...l, staleAtMs: l.staleAtMs ?? input.nowMs }))
  if (!input.pageId) return [...layers]
  return layers.map((l) =>
    l.pageId === input.pageId ? { ...l, staleAtMs: l.staleAtMs ?? input.nowMs } : l,
  )
}

/** Rules 2 and 4: the pages marked stale, in page order. */
export function stalePages(layers: readonly PageTextLayer[]): string[] {
  return layers.filter((l) => l.staleAtMs !== null).map((l) => l.pageId)
}

/** Rule 5: a rebuild covers the stale pages and touches nothing else. */
export function rebuildPlan(layers: readonly PageTextLayer[]): string[] {
  return stalePages(layers)
}

/** Rule 4: a stale layer still answers search, and says that it is stale. */
export function searchAnswer(layer: PageTextLayer): 'fresh' | 'stale' {
  return layer.staleAtMs === null ? 'fresh' : 'stale'
}

/** Rule 7: a rebuilt page loses its stale mark as the rebuild finishes. */
export function clearStale(layers: readonly PageTextLayer[], pageId: string): PageTextLayer[] {
  return layers.map((l) => (l.pageId === pageId ? { ...l, staleAtMs: null } : l))
}

export interface AnchoredHighlight {
  id: string
  pageId: string
  box: { x0: number; y0: number; x1: number; y1: number }
}

function boxStillMatches(box: AnchoredHighlight['box'], boxes: readonly WordBox[]): boolean {
  return boxes.some((b) => b.x0 <= box.x0 && b.y0 <= box.y0 && b.x1 >= box.x1 && b.y1 >= box.y1)
}

/**
 * Rule 6: highlights whose box no longer sits on any word of their layer. They stay where they are
 * and are listed for review; nothing here moves them.
 */
export function highlightsToReview(
  layers: readonly PageTextLayer[],
  highlights: readonly AnchoredHighlight[],
): string[] {
  const out: string[] = []
  for (const highlight of highlights) {
    const candidates = layers.filter((l) => l.pageId === highlight.pageId)
    if (candidates.length === 0) continue
    const newest = candidates.reduce((top, l) => (l.revision > top.revision ? l : top))
    if (!boxStillMatches(highlight.box, newest.boxes)) out.push(highlight.id)
  }
  return out
}
