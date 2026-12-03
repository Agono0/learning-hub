/**
 * ZNE-006: suggested regions from ink spacing, computed here on the device and
 * offered, never applied. Rule 1: off by default, so a caller has to ask.
 */
export interface InkPoint {
  x: number
  y: number
}

export interface InkStroke {
  points: InkPoint[]
}

export interface RegionSuggestion {
  rect: { x: number; y: number; w: number; h: number }
  strokeCount: number
}

export interface SuggestOptions {
  enabled?: boolean
  /** Strokes closer than this, as a fraction of the page, join one region. */
  gap?: number
}

const DEFAULT_GAP = 0.04

export function suggestRegions(
  strokes: InkStroke[],
  options: SuggestOptions = {},
): RegionSuggestion[] {
  if (!options.enabled) return []
  const gap = options.gap ?? DEFAULT_GAP
  const boxes = strokes
    .map((s) => {
      const xs = s.points.map((p) => p.x)
      const ys = s.points.map((p) => p.y)
      if (xs.length === 0) return null
      return {
        x: Math.min(...xs),
        y: Math.min(...ys),
        right: Math.max(...xs),
        bottom: Math.max(...ys),
      }
    })
    .filter((b): b is { x: number; y: number; right: number; bottom: number } => b !== null)
    .sort((a, b) => a.y - b.y || a.x - b.x)

  const groups: { x: number; y: number; right: number; bottom: number; count: number }[] = []
  for (const box of boxes) {
    const last = groups.at(-1)
    if (last && box.y <= last.bottom + gap && box.x <= last.right + gap) {
      last.x = Math.min(last.x, box.x)
      last.y = Math.min(last.y, box.y)
      last.right = Math.max(last.right, box.right)
      last.bottom = Math.max(last.bottom, box.bottom)
      last.count += 1
    } else {
      groups.push({ ...box, count: 1 })
    }
  }

  return groups.map((g) => ({
    rect: { x: g.x, y: g.y, w: g.right - g.x, h: g.bottom - g.y },
    strokeCount: g.count,
  }))
}
