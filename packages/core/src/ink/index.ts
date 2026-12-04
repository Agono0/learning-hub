/**
 * Ink as vectors: the stroke model, compact storage, smoothing, erasing,
 * selection transforms and SVG export (spec 18/01 INK-001, INK-004, INK-005,
 * INK-008).
 *
 * AS-BUILT: `InkPad.tsx` draws on a canvas and stores a PNG data URL, so ink
 * cannot be edited, selected, searched or exported as vectors. This module is the
 * pure model underneath a vector pad: no canvas, no DOM, no clock. Coordinates
 * are page units (not screen pixels), so zoom never changes stored data.
 */

import { dashArray, PEN_PATTERNS, type PenPattern } from './presets'

export interface InkPoint {
  x: number
  y: number
  /** Pen pressure 0..1. 0.5 when the device reports none. */
  p: number
  /** Milliseconds since the stroke started. */
  t: number
}

export type InkStrokeKind = 'pen' | 'highlighter' | 'shape'

export interface InkStroke {
  id: string
  kind: InkStrokeKind
  color: string
  /** Base width in page units. Pressure scales it per point. */
  width: number
  points: InkPoint[]
  /** Line pattern from the pen preset; absent means solid. */
  pattern?: PenPattern
  /** Set when this stroke was cut out of another by the pixel eraser, so lineage survives (INK-005). */
  splitFrom?: string
}

export const INK_PAYLOAD_VERSION = 1
/** A single stroke longer than this is cut in two at save time, so one huge stroke never stalls a save. */
export const MAX_POINTS_PER_STROKE = 5000

// ─── Geometry ───────────────────────────────────────────────────────────────

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

export function strokeBox(s: InkStroke): Box | null {
  if (s.points.length === 0) return null
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const p of s.points) {
    if (p.x < x0) x0 = p.x
    if (p.y < y0) y0 = p.y
    if (p.x > x1) x1 = p.x
    if (p.y > y1) y1 = p.y
  }
  const pad = s.width / 2
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad }
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0
}

/** Distance from point (px, py) to the segment (ax, ay)-(bx, by). */
export function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return Math.hypot(px - ax, py - ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

// ─── Smoothing (Ramer-Douglas-Peucker) ──────────────────────────────────────

/**
 * Drop points that lie within `epsilon` of the line between their neighbours.
 * Keeps the first and last point and the pressure of every kept point. Iterative,
 * so a 5000 point stroke cannot overflow the call stack.
 */
export function simplifyStroke(points: readonly InkPoint[], epsilon: number): InkPoint[] {
  if (points.length <= 2 || epsilon <= 0) return [...points]
  const keep = new Array<boolean>(points.length).fill(false)
  keep[0] = true
  keep[points.length - 1] = true
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length > 0) {
    const [lo, hi] = stack.pop()!
    let worst = -1
    let worstD = 0
    const a = points[lo]!
    const b = points[hi]!
    for (let i = lo + 1; i < hi; i++) {
      const d = distToSegment(points[i]!.x, points[i]!.y, a.x, a.y, b.x, b.y)
      if (d > worstD) {
        worstD = d
        worst = i
      }
    }
    if (worst !== -1 && worstD > epsilon) {
      keep[worst] = true
      stack.push([lo, worst], [worst, hi])
    }
  }
  return points.filter((_, i) => keep[i])
}

// ─── Compact payload (INK-001) ──────────────────────────────────────────────

/** Stored form of a stroke: integers delta-encoded at 1/100 page unit, pressure 0..255, time deltas in ms. */
export interface StrokePayload {
  v: number
  k: InkStrokeKind
  c: string
  w: number
  /** Flat deltas: [dx, dy, dp, dt, dx, dy, dp, dt, ...]; the first group is absolute. */
  d: number[]
  sf?: string
  /** Pen pattern, omitted when solid so older payloads stay byte-identical. */
  pa?: PenPattern
}

const SCALE = 100

export function encodeStroke(s: InkStroke): StrokePayload {
  const d: number[] = []
  let px = 0
  let py = 0
  let pp = 0
  let pt = 0
  for (const pt0 of s.points) {
    const x = Math.round(pt0.x * SCALE)
    const y = Math.round(pt0.y * SCALE)
    const p = Math.round(Math.max(0, Math.min(1, pt0.p)) * 255)
    const t = Math.round(pt0.t)
    d.push(x - px, y - py, p - pp, t - pt)
    px = x
    py = y
    pp = p
    pt = t
  }
  return {
    v: INK_PAYLOAD_VERSION,
    k: s.kind,
    c: s.color,
    w: s.width,
    d,
    ...(s.splitFrom ? { sf: s.splitFrom } : {}),
    ...(s.pattern && s.pattern !== 'solid' ? { pa: s.pattern } : {}),
  }
}

/** Decode a stored payload. Returns null for an unknown version or a malformed body, never throws. */
export function decodeStroke(id: string, raw: unknown): InkStroke | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<StrokePayload>
  if (p.v !== INK_PAYLOAD_VERSION) return null
  if (!Array.isArray(p.d) || p.d.length % 4 !== 0 || !p.d.every((n) => Number.isFinite(n)))
    return null
  if (p.k !== 'pen' && p.k !== 'highlighter' && p.k !== 'shape') return null
  if (typeof p.c !== 'string' || typeof p.w !== 'number' || !(p.w > 0)) return null
  const points: InkPoint[] = []
  let x = 0
  let y = 0
  let pr = 0
  let t = 0
  for (let i = 0; i < p.d.length; i += 4) {
    x += p.d[i]!
    y += p.d[i + 1]!
    pr += p.d[i + 2]!
    t += p.d[i + 3]!
    points.push({ x: x / SCALE, y: y / SCALE, p: pr / 255, t })
  }
  const pattern = p.pa && PEN_PATTERNS.includes(p.pa) ? p.pa : undefined
  return {
    id,
    kind: p.k,
    color: p.c,
    width: p.w,
    points,
    ...(p.sf ? { splitFrom: p.sf } : {}),
    ...(pattern && pattern !== 'solid' ? { pattern } : {}),
  }
}

/** Cut an over-long stroke into consecutive pieces that share their joint point. */
export function chunkStroke(s: InkStroke, max = MAX_POINTS_PER_STROKE): InkStroke[] {
  if (s.points.length <= max) return [s]
  const out: InkStroke[] = []
  for (let i = 0, n = 0; i < s.points.length - 1; i += max - 1, n++) {
    out.push({ ...s, id: `${s.id}~${n}`, points: s.points.slice(i, i + max) })
  }
  return out
}

// ─── Eraser (INK-005) ───────────────────────────────────────────────────────

/** Does a circle of `radius` at (x, y) touch the stroke? */
export function strokeHit(s: InkStroke, x: number, y: number, radius: number): boolean {
  const box = strokeBox(s)
  if (
    !box ||
    !boxesIntersect(box, { x0: x - radius, y0: y - radius, x1: x + radius, y1: y + radius })
  )
    return false
  const reach = radius + s.width / 2
  if (s.points.length === 1) return Math.hypot(x - s.points[0]!.x, y - s.points[0]!.y) <= reach
  for (let i = 1; i < s.points.length; i++) {
    const a = s.points[i - 1]!
    const b = s.points[i]!
    if (distToSegment(x, y, a.x, a.y, b.x, b.y) <= reach) return true
  }
  return false
}

/**
 * Stroke eraser: remove every stroke the eraser touches. Returns the survivors and the removed ids
 * (spec 18/20 IRQ-005: whole stroke erase, and the removal is one step the caller can undo).
 */
export function eraseStrokes(
  strokes: readonly InkStroke[],
  x: number,
  y: number,
  radius: number,
): { kept: InkStroke[]; removed: string[] } {
  const kept: InkStroke[] = []
  const removed: string[] = []
  for (const s of strokes) {
    if (strokeHit(s, x, y, radius)) removed.push(s.id)
    else kept.push(s)
  }
  return { kept, removed }
}

/**
 * Pixel eraser: cut the stroke where the eraser touched it (spec 18/20 IRQ-005 rules 2 and 5: only the
 * covered part goes, and the cut pieces keep `splitFrom` so the undo restores the exact shape). Points inside the
 * eraser are dropped; the runs between them become new strokes that keep the
 * original's look and record `splitFrom`, so lineage is never lost. A stroke the
 * eraser does not touch is returned unchanged.
 */
export function erasePixels(s: InkStroke, x: number, y: number, radius: number): InkStroke[] {
  if (!strokeHit(s, x, y, radius)) return [s]
  const runs: InkPoint[][] = []
  let run: InkPoint[] = []
  for (const p of s.points) {
    if (Math.hypot(p.x - x, p.y - y) <= radius) {
      if (run.length > 0) runs.push(run)
      run = []
    } else run.push(p)
  }
  if (run.length > 0) runs.push(run)
  // The eraser can touch a segment between two points without covering either point; split that too.
  if (runs.length === 1 && runs[0]!.length === s.points.length) {
    const cut = s.points.findIndex((_, i) => {
      if (i === 0) return false
      const a = s.points[i - 1]!
      const b = s.points[i]!
      return distToSegment(x, y, a.x, a.y, b.x, b.y) <= radius
    })
    if (cut > 0)
      return [s.points.slice(0, cut), s.points.slice(cut)]
        .filter((r) => r.length > 0)
        .map((points, i) => ({
          ...s,
          id: `${s.id}~${i}`,
          points,
          splitFrom: s.splitFrom ?? s.id,
        }))
  }
  return runs
    .filter((r) => r.length >= 1)
    .map((points, i) => ({ ...s, id: `${s.id}~${i}`, points, splitFrom: s.splitFrom ?? s.id }))
}

// ─── Selection transforms (INK-004) ─────────────────────────────────────────

export function selectionBox(strokes: readonly InkStroke[]): Box | null {
  let out: Box | null = null
  for (const s of strokes) {
    const b = strokeBox(s)
    if (!b) continue
    out = out
      ? {
          x0: Math.min(out.x0, b.x0),
          y0: Math.min(out.y0, b.y0),
          x1: Math.max(out.x1, b.x1),
          y1: Math.max(out.y1, b.y1),
        }
      : b
  }
  return out
}

/**
 * Strokes whose box lies fully inside the lasso rectangle (spec 18/21 LYR-003 rule 1: a lasso selects
 * every object whose bounds are fully inside it, never one it merely crosses).
 */
export function selectInside(strokes: readonly InkStroke[], rect: Box): InkStroke[] {
  return strokes.filter((s) => {
    const b = strokeBox(s)
    return b !== null && b.x0 >= rect.x0 && b.y0 >= rect.y0 && b.x1 <= rect.x1 && b.y1 <= rect.y1
  })
}

export function moveStrokes(strokes: readonly InkStroke[], dx: number, dy: number): InkStroke[] {
  return strokes.map((s) => ({
    ...s,
    points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
  }))
}

/** Scale about a fixed point. Width scales with the geometry, so a doubled drawing keeps its look. */
export function scaleStrokes(
  strokes: readonly InkStroke[],
  factor: number,
  cx: number,
  cy: number,
): InkStroke[] {
  if (!(factor > 0) || !Number.isFinite(factor)) return strokes.map((s) => s)
  return strokes.map((s) => ({
    ...s,
    width: s.width * factor,
    points: s.points.map((p) => ({
      ...p,
      x: cx + (p.x - cx) * factor,
      y: cy + (p.y - cy) * factor,
    })),
  }))
}

/** Copy with fresh ids so the copy and the original stay independent. */
export function copyStrokes(
  strokes: readonly InkStroke[],
  newId: (old: string) => string,
  dx = 12,
  dy = 12,
): InkStroke[] {
  return moveStrokes(strokes, dx, dy)
    .map((s) => ({ ...s, id: newId(s.id), splitFrom: undefined }))
    .map((s) => {
      const { splitFrom: _drop, ...rest } = s
      return rest
    })
}

// ─── SVG export (INK-008) ───────────────────────────────────────────────────

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A colour is only written when it is a plain hex or a simple name; anything else becomes black. */
function safeColor(c: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(c) || /^[a-zA-Z]{3,20}$/.test(c) ? c : '#000000'
}

const num = (n: number) => String(Math.round(n * 100) / 100)

/** One SVG document for a page. Strokes become paths; a single point becomes a dot. Highlighter strokes are translucent. */
export function strokesToSvg(
  strokes: readonly InkStroke[],
  width: number,
  height: number,
  background?: string,
): string {
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}" height="${num(height)}" viewBox="0 0 ${num(width)} ${num(height)}">`,
  ]
  if (background)
    parts.push(`<rect width="100%" height="100%" fill="${esc(safeColor(background))}"/>`)
  for (const s of strokes) {
    if (s.points.length === 0) continue
    const color = esc(safeColor(s.color))
    const opacity = s.kind === 'highlighter' ? ' stroke-opacity="0.4"' : ''
    if (s.points.length === 1) {
      const p = s.points[0]!
      parts.push(
        `<circle cx="${num(p.x)}" cy="${num(p.y)}" r="${num(s.width / 2)}" fill="${color}"/>`,
      )
      continue
    }
    const d = s.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`).join(' ')
    const dash = s.pattern ? dashArray(s.pattern, s.width) : null
    const dashAttr = dash ? ` stroke-dasharray="${dash}"` : ''
    parts.push(
      `<path d="${d}" fill="none" stroke="${color}"${opacity}${dashAttr} stroke-width="${num(s.width)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
  }
  parts.push('</svg>')
  return parts.join('\n')
}
