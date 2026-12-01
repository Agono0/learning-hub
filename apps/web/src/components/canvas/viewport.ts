/**
 * Canvas viewport (spec 05.46 KNW-590): zoom and pan math for a board.
 *
 * Zoom clamps at 10 and 400 percent (rule 1), shortcuts step by 10
 * percent (rule 2), fit to content and fit to selection are derived
 * (rule 3), and zoom centers on the pointer (rule 5). The level is saved
 * per board per device in localStorage (rule 7). Pure functions; the
 * React surface binds pointer, wheel and touch events to them.
 */

export const ZOOM_MIN = 0.1
export const ZOOM_MAX = 4
/** Zoom shortcuts step by 10 percent (rule 2). */
export const ZOOM_STEP = 0.1

export interface Viewport {
  /** Zoom factor, 0.1 to 4 (10 to 400 percent). */
  zoom: number
  /** Board coordinates at the top-left of the viewport. */
  x: number
  y: number
}

export interface BoardRect {
  x: number
  y: number
  width: number
  height: number
}

export function clampZoom(zoom: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom))
}

/** Step by 10 percent, clamped (rules 1-2). */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  // Round first so float drift does not accumulate over many steps.
  return clampZoom(Math.round((zoom + direction * ZOOM_STEP) * 100) / 100)
}

/**
 * Zoom around a pointer position (rule 5): the board point under the
 * pointer stays under the pointer.
 */
export function zoomAt(
  view: Viewport,
  nextZoom: number,
  pointer: { x: number; y: number },
): Viewport {
  const zoom = clampZoom(nextZoom)
  if (zoom === view.zoom) return view
  const boardX = view.x + pointer.x / view.zoom
  const boardY = view.y + pointer.y / view.zoom
  return { zoom, x: boardX - pointer.x / zoom, y: boardY - pointer.y / zoom }
}

/** Pan by a screen-space delta (space drag, middle button, two fingers). */
export function panBy(view: Viewport, dx: number, dy: number): Viewport {
  return { ...view, x: view.x - dx / view.zoom, y: view.y - dy / view.zoom }
}

/**
 * Fit a content rectangle into the viewport (rule 3), with padding and
 * the same zoom clamps. Fit to selection with one node centers on it
 * (acceptance: one node works).
 */
export function fitRect(content: BoardRect, viewport: BoardRect, padding = 40): Viewport {
  const width = Math.max(1, content.width)
  const height = Math.max(1, content.height)
  const zoom = clampZoom(
    Math.min((viewport.width - 2 * padding) / width, (viewport.height - 2 * padding) / height),
  )
  return {
    zoom,
    x: content.x + width / 2 - viewport.width / 2 / zoom,
    y: content.y + height / 2 - viewport.height / 2 / zoom,
  }
}

/** Bounding box of board nodes; null when the board is empty. */
export function contentBounds(
  nodes: readonly { x: number; y: number; width: number; height: number }[],
): BoardRect | null {
  if (nodes.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const n of nodes) {
    minX = Math.min(minX, n.x)
    minY = Math.min(minY, n.y)
    maxX = Math.max(maxX, n.x + n.width)
    maxY = Math.max(maxY, n.y + n.height)
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

/* -------------------------------------------------------------------------- */
/* Per-board per-device persistence (rule 7)                                   */
/* -------------------------------------------------------------------------- */

const storageKey = (boardId: string) => `canvas-viewport:${boardId}`

export function loadViewport(boardId: string): Viewport | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey(boardId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Viewport
    if (
      typeof parsed.zoom !== 'number' ||
      typeof parsed.x !== 'number' ||
      typeof parsed.y !== 'number'
    )
      return null
    return { zoom: clampZoom(parsed.zoom), x: parsed.x, y: parsed.y }
  } catch {
    return null
  }
}

export function saveViewport(boardId: string, view: Viewport): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(boardId), JSON.stringify(view))
  } catch {
    // Storage full or blocked: the viewport simply does not persist.
  }
}

/** The zoom level shown and typed as a percent (rule 6). */
export function zoomPercent(zoom: number): number {
  return Math.round(zoom * 100)
}

export function parseZoomPercent(raw: string): number | null {
  const n = Number(raw.replace(/%\s*$/, ''))
  if (!Number.isFinite(n)) return null
  return clampZoom(n / 100)
}
