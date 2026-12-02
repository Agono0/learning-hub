/**
 * FRG-005: an ink diagram kept as a fragment, with alt text and a zoom.
 *
 * A diagram is the one fragment kind that cannot be read back as words, so the
 * alt text is required: saving an unlabeled picture would put something in front
 * of a screen reader user that nobody can describe.
 */
import { strokeBox } from '../ink'
import type { InkStroke } from '../ink'
import { fragmentError, type Fragment, type FragmentResult, type FragmentSource } from './types'
import { saveFragment } from './save'

export const DIAGRAM_MIN_ZOOM = 0.25
export const DIAGRAM_MAX_ZOOM = 4

export interface DiagramInput {
  strokes: InkStroke[]
  /** Required: what the diagram shows, in words. */
  altText: string
  zoom?: number
  title?: string
  tags?: string[]
  source?: FragmentSource
  now?: Date
  id?: string
}

export function diagramFragment(input: DiagramInput): FragmentResult<{ fragment: Fragment }> {
  if (!input.altText.trim()) return fragmentError('missing_alt_text')
  if (input.strokes.length === 0) return fragmentError('empty_selection')
  const zoom = clampZoom(input.zoom)
  return saveFragment({
    kind: 'ink',
    text: '',
    title: input.title ?? input.altText,
    tags: input.tags,
    source: input.source,
    description: input.altText.trim(),
    ink: input.strokes,
    zoom,
    now: input.now,
    id: input.id,
  })
}

function clampZoom(zoom: number | undefined): number {
  if (zoom === undefined || !Number.isFinite(zoom)) return 1
  return Math.min(DIAGRAM_MAX_ZOOM, Math.max(DIAGRAM_MIN_ZOOM, zoom))
}

/** The zoom the diagram opens at, clamped to a range a person can still use. */
export function zoomTo(fragment: Fragment, zoom: number): Fragment {
  return { ...fragment, zoom: clampZoom(zoom) }
}

/** Bounds of the diagram in page units, for sizing the export and the zoom. */
export function diagramBounds(fragment: Fragment): { width: number; height: number } | null {
  const strokes = fragment.ink ?? []
  if (strokes.length === 0) return null
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const stroke of strokes) {
    const box = strokeBox(stroke)
    if (!box) continue
    x0 = Math.min(x0, box.x0)
    y0 = Math.min(y0, box.y0)
    x1 = Math.max(x1, box.x1)
    y1 = Math.max(y1, box.y1)
  }
  if (!Number.isFinite(x0)) return null
  return { width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) }
}

/** FRG-005 rule 3: what an export of the diagram carries. */
export interface DiagramExport {
  altText: string
  zoom: number
  strokeCount: number
  width: number
  height: number
}

export function diagramExport(fragment: Fragment): DiagramExport | null {
  const bounds = diagramBounds(fragment)
  if (!bounds) return null
  return {
    altText: fragment.description ?? '',
    zoom: clampZoom(fragment.zoom),
    strokeCount: (fragment.ink ?? []).length,
    width: bounds.width,
    height: bounds.height,
  }
}
