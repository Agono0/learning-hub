/**
 * Per-widget size constraints (DSG-901).
 *
 * A widget type declares its minimum and maximum footprint in grid units and, when it needs one, an
 * aspect rule. The designer never refuses a drop for being too small: it places the widget at its
 * minimum and says so. A layout loaded with a widget below its current minimum is repaired on open,
 * and the repair is reported to the lint list.
 */

export interface SizeConstraint {
  minW: number
  minH: number
  maxW: number
  maxH: number
  /** Width to height ratio the widget needs, e.g. 1 for square, 2 for 2:1. */
  aspect?: number
}

export interface Size {
  w: number
  h: number
}

export const GRID_WIDTH_UNITS = 12

/** A widget with no maximum grows to the grid width but never past the page body (rule 6). */
export function effectiveMax(constraint: SizeConstraint): Size {
  return {
    w: Math.min(constraint.maxW, GRID_WIDTH_UNITS),
    h: constraint.maxH,
  }
}

export function withinConstraint(constraint: SizeConstraint, size: Size): boolean {
  const max = effectiveMax(constraint)
  return (
    size.w >= constraint.minW && size.h >= constraint.minH && size.w <= max.w && size.h <= max.h
  )
}

/** Clamp a size into range without applying the aspect rule. */
export function clampSize(constraint: SizeConstraint, size: Size): Size {
  const max = effectiveMax(constraint)
  return {
    w: Math.min(Math.max(Math.round(size.w), constraint.minW), max.w),
    h: Math.min(Math.max(Math.round(size.h), constraint.minH), max.h),
  }
}

/** Nearest valid size for an aspect rule, keeping the requested area as close as possible (rule 2). */
export function snapToAspect(constraint: SizeConstraint, size: Size): Size {
  const clamped = clampSize(constraint, size)
  if (!constraint.aspect) return clamped
  const max = effectiveMax(constraint)
  const candidates: Size[] = []
  for (let w = constraint.minW; w <= max.w; w += 1) {
    const h = Math.round(w / constraint.aspect)
    if (h >= constraint.minH && h <= max.h) candidates.push({ w, h })
  }
  if (candidates.length === 0) return clamped
  return candidates.reduce((best, candidate) => {
    const bestDelta = Math.abs(best.w - clamped.w) + Math.abs(best.h - clamped.h)
    const candidateDelta = Math.abs(candidate.w - clamped.w) + Math.abs(candidate.h - clamped.h)
    return candidateDelta < bestDelta ? candidate : best
  })
}

export interface PlacementSize {
  id: string
  w: number
  h: number
}

export interface SizeRepair {
  id: string
  from: Size
  to: Size
  /** Why it moved, for the lint row and the "placed at minimum" note. */
  reason: 'below-minimum' | 'above-maximum' | 'aspect'
}

/** Repair one placement; null when it is already valid. */
export function repairPlacement(
  constraint: SizeConstraint,
  placement: PlacementSize,
): SizeRepair | null {
  const from = { w: placement.w, h: placement.h }
  const max = effectiveMax(constraint)
  if (from.w < constraint.minW || from.h < constraint.minH) {
    return {
      id: placement.id,
      from,
      to: snapToAspect(constraint, { w: constraint.minW, h: constraint.minH }),
      reason: 'below-minimum',
    }
  }
  if (from.w > max.w || from.h > max.h) {
    return { id: placement.id, from, to: snapToAspect(constraint, from), reason: 'above-maximum' }
  }
  const snapped = snapToAspect(constraint, from)
  if (snapped.w !== from.w || snapped.h !== from.h) {
    return { id: placement.id, from, to: snapped, reason: 'aspect' }
  }
  return null
}

/** A drop smaller than the minimum places the widget at its minimum and says so (rule 3). */
export function dropSize(
  constraint: SizeConstraint,
  requested: Size,
): { size: Size; note: 'placed-at-minimum' | null } {
  if (requested.w < constraint.minW || requested.h < constraint.minH) {
    return {
      size: snapToAspect(constraint, { w: constraint.minW, h: constraint.minH }),
      note: 'placed-at-minimum',
    }
  }
  return { size: snapToAspect(constraint, requested), note: null }
}

/** Every repair a layout needs on open, for the lint list (rule 4). */
export function repairLayout(
  constraints: Readonly<Record<string, SizeConstraint>>,
  placements: readonly PlacementSize[],
): SizeRepair[] {
  return placements.flatMap((placement) => {
    const constraint = constraints[placement.id.split(':')[0]]
    if (!constraint) return []
    const repair = repairPlacement(constraint, placement)
    return repair ? [repair] : []
  })
}
