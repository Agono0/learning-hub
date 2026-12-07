/**
 * Breakpoints (VTB-130). A template declares an ordered list; the base has no
 * condition and each other breakpoint overrides it inside a width range. The
 * first wave allows min-width or max-width in one template, not both, so the
 * cascade has one direction. Widths are measured on the template container,
 * not the window.
 */
import { TEMPLATE_LIMITS, type Breakpoint, type TemplateDocument } from './schema'

export const DEFAULT_BREAKPOINTS: readonly Breakpoint[] = [
  { id: 'base', label: 'Phone', condition: { type: 'none' } },
  { id: 'tablet', label: 'Tablet', condition: { type: 'minWidth', px: 640 } },
  { id: 'desktop', label: 'Desktop', condition: { type: 'minWidth', px: 1024 } },
]

/** Preview widths only. They are not stored in the document (rule 7). */
export const DEVICE_PREVIEW_WIDTHS = { phone: 390, tablet: 820, desktop: 1280 } as const

export function validateBreakpoints(bps: readonly Breakpoint[]): string[] {
  const errors: string[] = []
  if (bps.length === 0) return ['at least the base breakpoint is required']
  if (bps.length > TEMPLATE_LIMITS.maxBreakpoints) {
    errors.push(`at most ${TEMPLATE_LIMITS.maxBreakpoints} breakpoints`)
  }
  const ids = new Set<string>()
  let bases = 0
  let mins = 0
  let maxs = 0
  const widths = new Set<string>()
  for (const b of bps) {
    if (ids.has(b.id)) errors.push(`duplicate breakpoint id ${b.id}`)
    ids.add(b.id)
    const c = b.condition
    if (c.type === 'none') bases++
    else {
      if (c.type === 'minWidth') mins++
      else maxs++
      const key = `${c.type}:${c.px}`
      if (widths.has(key)) errors.push(`two breakpoints share ${c.type} ${c.px}`)
      widths.add(key)
    }
  }
  if (bases !== 1) errors.push(`exactly one base breakpoint is required, found ${bases}`)
  if (mins > 0 && maxs > 0) errors.push('min-width and max-width cannot be mixed')
  return errors
}

/** Does a breakpoint apply at this container width? */
export function breakpointMatches(b: Breakpoint, width: number): boolean {
  const c = b.condition
  if (c.type === 'none') return true
  if (c.type === 'minWidth') return width >= c.px
  return width <= c.px
}

/**
 * Specificity rank, least to most specific: base first, then min-widths by
 * ascending width, or max-widths by descending width (a narrower max is more
 * specific). The rank is what the cascade sorts by.
 */
export function cascadeOrder(bps: readonly Breakpoint[]): Breakpoint[] {
  const rank = (b: Breakpoint): number => {
    const c = b.condition
    if (c.type === 'none') return -Infinity
    if (c.type === 'minWidth') return c.px
    return 100000 - c.px
  }
  return [...bps].sort((a, b) => {
    const d = rank(a) - rank(b)
    return d === 0 ? 0 : d < 0 ? -1 : 1
  })
}

/** Matching breakpoints at a width, least to most specific. */
export function matchingBreakpoints(bps: readonly Breakpoint[], width: number): Breakpoint[] {
  return cascadeOrder(bps).filter((b) => breakpointMatches(b, width))
}

export type DeleteBreakpointMode = 'delete-declarations' | 'merge-into-previous'

/**
 * Delete a breakpoint without silently dropping declarations (rule 8). The
 * caller chooses: drop its declarations, or move them to the previous
 * breakpoint in cascade order (the base for the first one). A declaration that
 * would land on a property the target already declares keeps the target's
 * value, so a merge never overrides what was there. Returns a new document.
 */
export function deleteBreakpoint(
  doc: TemplateDocument,
  id: string,
  mode: DeleteBreakpointMode,
): { doc: TemplateDocument; moved: number; dropped: number } {
  const order = cascadeOrder(doc.breakpoints)
  const idx = order.findIndex((b) => b.id === id)
  if (idx < 0) throw new Error(`unknown breakpoint ${id}`)
  if (order[idx].condition.type === 'none') throw new Error('the base breakpoint cannot be deleted')
  const target = order[idx - 1]
  const baseId = order[0].id
  const next = structuredClone(doc)
  next.breakpoints = next.breakpoints.filter((b) => b.id !== id)
  let moved = 0
  let dropped = 0
  const targetKey = (d: { property: string; state: string }) => `${d.property}|${d.state}`
  for (const layer of Object.values(next.styleLayers)) {
    const have = new Set(
      layer.declarations.filter((d) => (d.breakpoint ?? baseId) === target.id).map(targetKey),
    )
    const kept: typeof layer.declarations = []
    for (const d of layer.declarations) {
      if (d.breakpoint !== id) {
        kept.push(d)
        continue
      }
      if (mode === 'merge-into-previous' && !have.has(targetKey(d))) {
        kept.push({
          ...d,
          breakpoint: target.condition.type === 'none' ? undefined : target.id,
        })
        moved++
      } else dropped++
    }
    layer.declarations = kept
  }
  for (const n of Object.values(next.nodes)) {
    if (Object.hasOwn(n.hidden, id)) {
      const v = n.hidden[id]
      delete n.hidden[id]
      if (mode === 'merge-into-previous' && !Object.hasOwn(n.hidden, target.id)) {
        n.hidden[target.id] = v
        moved++
      } else dropped++
    }
  }
  return { doc: next, moved, dropped }
}
