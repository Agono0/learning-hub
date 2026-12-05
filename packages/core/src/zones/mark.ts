/**
 * ZNE-001: marking, moving, resizing and the keyboard alternative.
 *
 * A region that has no label cannot be found again, and a region with no area
 * cannot be seen, so both are refused with a named code instead of being saved
 * and confusing the next reader.
 */
import { regionKey, type Region, type RegionKind, type RegionRect } from './types'

export type RegionError = 'label_required' | 'empty_region' | 'not_found'

export interface SaveResult {
  regions: Region[]
  region?: Region
  error?: RegionError
}

export interface NewRegion {
  id: string
  page: number
  label: string
  kind?: RegionKind
  rect: RegionRect
  text?: string
}

const MIN_AREA = 0.0001

export function saveRegion(regions: Region[], input: NewRegion): SaveResult {
  const label = input.label.trim()
  if (!label) return { regions, error: 'label_required' }
  const { rect } = input
  if (!(rect.w > 0) || !(rect.h > 0) || rect.w * rect.h < MIN_AREA) {
    return { regions, error: 'empty_region' }
  }
  const region: Region = {
    id: input.id,
    page: input.page,
    label,
    kind: input.kind ?? 'text',
    rect: clampRect(rect),
    text: input.text ?? '',
    noteIds: [],
  }
  return { regions: [...regions, region], region }
}

/** ZNE-008 rule 3: a drag past the edge clamps the origin, it does not shrink the region. */
export function clampRect(rect: RegionRect): RegionRect {
  const w = Math.min(1, Math.max(0, rect.w))
  const h = Math.min(1, Math.max(0, rect.h))
  return {
    x: Math.min(Math.max(0, rect.x), 1 - w),
    y: Math.min(Math.max(0, rect.y), 1 - h),
    w,
    h,
  }
}

export function moveRegion(regions: Region[], id: string, dx: number, dy: number): Region[] {
  return regions.map((r) =>
    r.id === id ? { ...r, rect: clampRect({ ...r.rect, x: r.rect.x + dx, y: r.rect.y + dy }) } : r,
  )
}

export function resizeRegion(regions: Region[], id: string, dw: number, dh: number): Region[] {
  return regions.map((r) =>
    r.id === id
      ? {
          ...r,
          rect: clampRect({
            ...r.rect,
            w: Math.max(MIN_AREA, r.rect.w + dw),
            h: Math.max(MIN_AREA, r.rect.h + dh),
          }),
        }
      : r,
  )
}

export const NUDGE_STEP = 0.01

/** ZNE-008 rule 4: arrows move, Shift plus arrows resize, both by 0.01 of the page. */
export function nudgeRegion(
  regions: Region[],
  id: string,
  key: 'left' | 'right' | 'up' | 'down',
  shift = false,
): Region[] {
  const dx = key === 'left' ? -NUDGE_STEP : key === 'right' ? NUDGE_STEP : 0
  const dy = key === 'up' ? -NUDGE_STEP : key === 'down' ? NUDGE_STEP : 0
  return shift ? resizeRegion(regions, id, dx, dy) : moveRegion(regions, id, dx, dy)
}

export function deleteRegion(
  regions: Region[],
  id: string,
): { regions: Region[]; removed?: Region } {
  const removed = regions.find((r) => r.id === id)
  if (!removed) return { regions }
  return { regions: regions.filter((r) => r.id !== id), removed }
}

/** ZNE-008 rule 7: undo puts the same id and label back, it does not mint a new one. */
export function restoreRegion(regions: Region[], region: Region): Region[] {
  if (regions.some((r) => r.id === region.id)) return regions
  return [...regions, region]
}

/** ZNE-002 rule 4: filter by type. */
export function regionsOfKind(regions: Region[], kind: RegionKind): Region[] {
  return regions.filter((r) => r.kind === kind)
}

/** ZNE-002 rule 3: a type change is allowed and keeps everything else. */
export function changeRegionKind(regions: Region[], id: string, kind: RegionKind): Region[] {
  return regions.map((r) => (r.id === id ? { ...r, kind } : r))
}

export function findRegionByLabel(regions: Region[], label: string): Region | undefined {
  const key = regionKey(label)
  return regions.find((r) => regionKey(r.label) === key)
}
