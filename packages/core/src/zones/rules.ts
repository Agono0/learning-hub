/**
 * Limits and the checks a stored region passes, shared by the route, the repository and the screen so a region
 * the screen accepts is a region the server keeps (ZNE-001 rules 1 and 4, ZNE-008 rules 1 and 3).
 */
import { saveRegion, type RegionError } from './mark'
import { REGION_KINDS, type Region, type RegionKind, type RegionRect } from './types'

export const MAX_REGIONS_PER_PAGE = 200
export const MAX_LABEL_LENGTH = 120
export const MAX_REGION_TEXT_LENGTH = 2000
export const MAX_REGION_ID_LENGTH = 64

export type RegionCheckError = RegionError | 'bad_id' | 'bad_kind' | 'bad_rect' | 'label_too_long'

export interface RegionDraft {
  id: string
  page: number
  label: string
  kind?: string
  rect: RegionRect
  text?: string
}

const ID_RE = /^[A-Za-z0-9_.:-]+$/

export function isRegionKind(value: unknown): value is RegionKind {
  return typeof value === 'string' && (REGION_KINDS as string[]).includes(value)
}

/**
 * Checks a draft with the rules in `mark.ts` and returns the region exactly as it will be stored: the label
 * trimmed, the rectangle clamped inside the page, the kind defaulted to text. A refusal carries a named code.
 */
export function checkRegionDraft(
  draft: RegionDraft,
): { ok: true; region: Region } | { ok: false; error: RegionCheckError } {
  if (!draft.id || draft.id.length > MAX_REGION_ID_LENGTH || !ID_RE.test(draft.id))
    return { ok: false, error: 'bad_id' }
  if (draft.kind !== undefined && !isRegionKind(draft.kind)) return { ok: false, error: 'bad_kind' }
  const { x, y, w, h } = draft.rect
  if (![x, y, w, h].every((n) => Number.isFinite(n))) return { ok: false, error: 'bad_rect' }
  if (draft.label.trim().length > MAX_LABEL_LENGTH) return { ok: false, error: 'label_too_long' }
  const saved = saveRegion([], {
    id: draft.id,
    page: draft.page,
    label: draft.label,
    ...(draft.kind !== undefined ? { kind: draft.kind as RegionKind } : {}),
    rect: draft.rect,
    ...(draft.text !== undefined ? { text: draft.text.slice(0, MAX_REGION_TEXT_LENGTH) } : {}),
  })
  if (saved.error || !saved.region) return { ok: false, error: saved.error ?? 'empty_region' }
  return { ok: true, region: saved.region }
}
