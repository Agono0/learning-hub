/**
 * Pure editing operations for a canvas document.
 *
 * The UI never mutates a `CanvasDoc`. Each operation returns a new document (nodes
 * and edges that did not change keep their identity), so the editor can keep an undo
 * stack of whole documents and React can compare by reference.
 */
import {
  MAX_CANVAS_EDGES,
  MAX_CANVAS_NODES,
  MAX_COORD,
  MAX_NODE_SIZE,
  MIN_NODE_SIZE,
  normalizeColor,
  type Side,
} from './jsoncanvas'
import {
  DEFAULT_CARD,
  DEFAULT_TEXT_CARD,
  type CanvasDoc,
  type CanvasEdge,
  type CanvasNode,
} from './canvas-model'

/** A short unique id, 16 hex characters like Obsidian's. `random` is injectable for tests. */
export function newCanvasId(random: () => number = Math.random): string {
  let id = ''
  for (let i = 0; i < 16; i += 1) id += Math.floor(random() * 16).toString(16)
  return id
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(n)))
}
const clampCoord = (n: number) => clamp(n, -MAX_COORD, MAX_COORD)
const clampSize = (n: number) => clamp(n, MIN_NODE_SIZE, MAX_NODE_SIZE)

export type NewCard =
  | { type: 'text'; text?: string }
  | { type: 'page'; pageId: string }
  | { type: 'file'; fileId: string }
  | { type: 'link'; url: string }
  | { type: 'group'; label?: string }

/** Add a card centered on (cx, cy). Returns the same document when the node limit is reached. */
export function addCard(
  doc: CanvasDoc,
  card: NewCard,
  cx: number,
  cy: number,
  id: string = newCanvasId(),
): CanvasDoc {
  if (doc.nodes.length >= MAX_CANVAS_NODES) return doc
  const size =
    card.type === 'text'
      ? DEFAULT_TEXT_CARD
      : card.type === 'group'
        ? { width: 600, height: 400 }
        : DEFAULT_CARD
  const base = {
    id,
    x: clampCoord(cx - size.width / 2),
    y: clampCoord(cy - size.height / 2),
    width: size.width,
    height: size.height,
  }
  const node: CanvasNode =
    card.type === 'text'
      ? { ...base, type: 'text', text: card.text ?? '' }
      : card.type === 'page'
        ? { ...base, type: 'page', pageId: card.pageId }
        : card.type === 'file'
          ? { ...base, type: 'file', fileId: card.fileId }
          : card.type === 'link'
            ? { ...base, type: 'link', url: card.url }
            : { ...base, type: 'group', ...(card.label ? { label: card.label } : {}) }
  // Groups sit behind other cards, like Obsidian: they go first in the list.
  return { ...doc, nodes: card.type === 'group' ? [node, ...doc.nodes] : [...doc.nodes, node] }
}

/** Move a card by a delta. A group drags the cards fully inside it. */
export function moveCard(doc: CanvasDoc, id: string, dx: number, dy: number): CanvasDoc {
  const target = doc.nodes.find((n) => n.id === id)
  if (!target) return doc
  const moving = new Set([id])
  if (target.type === 'group') {
    for (const n of doc.nodes) if (n.id !== id && containedIn(n, target)) moving.add(n.id)
  }
  return {
    ...doc,
    nodes: doc.nodes.map((n) =>
      moving.has(n.id) ? { ...n, x: clampCoord(n.x + dx), y: clampCoord(n.y + dy) } : n,
    ),
  }
}

/** Resize a card; the top-left corner stays put. */
export function resizeCard(doc: CanvasDoc, id: string, width: number, height: number): CanvasDoc {
  return {
    ...doc,
    nodes: doc.nodes.map((n) =>
      n.id === id ? { ...n, width: clampSize(width), height: clampSize(height) } : n,
    ),
  }
}

/** Change a text card's text. Other card types ignore it. */
export function setCardText(doc: CanvasDoc, id: string, text: string): CanvasDoc {
  return {
    ...doc,
    nodes: doc.nodes.map((n) =>
      n.id === id && n.type === 'text' ? { ...n, text: text.slice(0, 50_000) } : n,
    ),
  }
}

export function setCardColor(doc: CanvasDoc, id: string, color: string | undefined): CanvasDoc {
  return {
    ...doc,
    nodes: doc.nodes.map((n) => {
      if (n.id !== id) return n
      const { color: _old, ...rest } = n
      return (color ? { ...rest, color } : rest) as CanvasNode
    }),
  }
}

/** Remove a card and every edge that touches it. */
export function removeCard(doc: CanvasDoc, id: string): CanvasDoc {
  if (!doc.nodes.some((n) => n.id === id)) return doc
  return {
    nodes: doc.nodes.filter((n) => n.id !== id),
    edges: doc.edges.filter((e) => e.fromNode !== id && e.toNode !== id),
  }
}

/** Connect two cards. Self edges, unknown cards and exact duplicates are refused (the same doc is returned). */
export function connectCards(
  doc: CanvasDoc,
  from: string,
  to: string,
  id: string = newCanvasId(),
): CanvasDoc {
  if (from === to || doc.edges.length >= MAX_CANVAS_EDGES) return doc
  const ids = new Set(doc.nodes.map((n) => n.id))
  if (!ids.has(from) || !ids.has(to)) return doc
  if (doc.edges.some((e) => e.fromNode === from && e.toNode === to)) return doc
  const a = doc.nodes.find((n) => n.id === from) as CanvasNode
  const b = doc.nodes.find((n) => n.id === to) as CanvasNode
  const [fromSide, toSide] = facingSides(a, b)
  const edge: CanvasEdge = { id, fromNode: from, fromSide, toNode: to, toSide }
  return { ...doc, edges: [...doc.edges, edge] }
}

export function removeEdge(doc: CanvasDoc, id: string): CanvasDoc {
  return doc.edges.some((e) => e.id === id)
    ? { ...doc, edges: doc.edges.filter((e) => e.id !== id) }
    : doc
}

export function setEdgeLabel(doc: CanvasDoc, id: string, label: string): CanvasDoc {
  return {
    ...doc,
    edges: doc.edges.map((e) => {
      if (e.id !== id) return e
      const { label: _old, ...rest } = e
      return label.trim() ? { ...rest, label: label.slice(0, 1000) } : rest
    }),
  }
}

/** Change a group's label. Other card types ignore it. An empty label removes it. */
export function setGroupLabel(doc: CanvasDoc, id: string, label: string): CanvasDoc {
  return {
    ...doc,
    nodes: doc.nodes.map((n) => {
      if (n.id !== id || n.type !== 'group') return n
      const { label: _old, ...rest } = n
      return (label.trim() ? { ...rest, label: label.slice(0, 500) } : rest) as CanvasNode
    }),
  }
}

/** Change an edge's color (a preset digit 1-6 or a hex color). Anything else clears it. */
export function setEdgeColor(doc: CanvasDoc, id: string, color: string | undefined): CanvasDoc {
  const clean = normalizeColor(color)
  return {
    ...doc,
    edges: doc.edges.map((e) => {
      if (e.id !== id) return e
      const { color: _old, ...rest } = e
      return clean ? { ...rest, color: clean } : rest
    }),
  }
}

/** Show or hide the arrow at one end of an edge. The default (to end arrow) is explicit here. */
export function setEdgeArrow(
  doc: CanvasDoc,
  id: string,
  end: 'from' | 'to',
  arrow: boolean,
): CanvasDoc {
  return {
    ...doc,
    edges: doc.edges.map((e) =>
      e.id !== id
        ? e
        : end === 'from'
          ? { ...e, fromEnd: arrow ? 'arrow' : 'none' }
          : { ...e, toEnd: arrow ? 'arrow' : 'none' },
    ),
  }
}

/** Offset in canvas units between a card and its copy. */
export const DUPLICATE_OFFSET = 30

/**
 * Copy a card next to the original. The copy has a new id and no edges. A copy of a group
 * does not take the cards inside it. Returns the same document when the id is unknown or
 * the card limit is reached.
 */
export function duplicateCard(
  doc: CanvasDoc,
  id: string,
  newId: string = newCanvasId(),
): CanvasDoc {
  const src = doc.nodes.find((n) => n.id === id)
  if (!src || doc.nodes.length >= MAX_CANVAS_NODES) return doc
  const copy = {
    ...src,
    id: newId,
    x: clampCoord(src.x + DUPLICATE_OFFSET),
    y: clampCoord(src.y + DUPLICATE_OFFSET),
  } as CanvasNode
  // A group stays behind the cards it holds, so its copy goes first like any new group.
  return { ...doc, nodes: src.type === 'group' ? [copy, ...doc.nodes] : [...doc.nodes, copy] }
}

/** The six preset colors as CSS colors (Obsidian's order: red, orange, yellow, green, cyan, purple). */
export const CANVAS_PRESET_COLORS: Record<string, string> = {
  '1': '#e03131',
  '2': '#e8590c',
  '3': '#f59f00',
  '4': '#2f9e44',
  '5': '#1098ad',
  '6': '#7048e8',
}

/** CSS color for a stored canvas color (a preset digit or hex), or undefined for none. */
export function canvasCssColor(color: string | undefined): string | undefined {
  if (!color) return undefined
  return CANVAS_PRESET_COLORS[color] ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : undefined)
}

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4

/** Clamp a zoom factor to the supported range; non-finite values give 1. */
export function clampZoom(z: number): number {
  return Number.isFinite(z) ? Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)) : 1
}

/**
 * The zoom that makes `bounds` (plus a margin) fit a viewport, never above 1: a small
 * canvas is not blown up, a large one shrinks to be seen whole.
 */
export function fitZoom(
  bounds: { width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  margin = 80,
): number {
  const w = bounds.width + margin * 2
  const h = bounds.height + margin * 2
  if (w <= 0 || h <= 0 || viewportWidth <= 0 || viewportHeight <= 0) return 1
  return clampZoom(Math.min(1, viewportWidth / w, viewportHeight / h))
}

// ─── Geometry ────────────────────────────────────────────────────────────────

export interface Point {
  x: number
  y: number
}
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export function centerOf(n: Rect): Point {
  return { x: n.x + n.width / 2, y: n.y + n.height / 2 }
}

/** A card is "inside" a group when its whole rectangle fits in the group's rectangle. */
export function containedIn(inner: Rect, outer: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  )
}

/** The point on a card's edge where an edge attaches. */
export function anchorPoint(n: Rect, side: Side): Point {
  switch (side) {
    case 'top':
      return { x: n.x + n.width / 2, y: n.y }
    case 'bottom':
      return { x: n.x + n.width / 2, y: n.y + n.height }
    case 'left':
      return { x: n.x, y: n.y + n.height / 2 }
    case 'right':
      return { x: n.x + n.width, y: n.y + n.height / 2 }
  }
}

/** Pick the sides that face each other: horizontal when the cards are further apart sideways than vertically. */
export function facingSides(a: Rect, b: Rect): [Side, Side] {
  const ca = centerOf(a)
  const cb = centerOf(b)
  const dx = cb.x - ca.x
  const dy = cb.y - ca.y
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? ['right', 'left'] : ['left', 'right']
  return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom']
}

/** Bounding box of all cards, or a default box for an empty canvas. */
export function canvasBounds(doc: CanvasDoc): Rect {
  if (doc.nodes.length === 0) return { x: 0, y: 0, width: 800, height: 600 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const n of doc.nodes) {
    minX = Math.min(minX, n.x)
    minY = Math.min(minY, n.y)
    maxX = Math.max(maxX, n.x + n.width)
    maxY = Math.max(maxY, n.y + n.height)
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

/** Cubic path between two anchors, for drawing an edge as an SVG `d` string. */
export function edgePath(a: Point, aSide: Side, b: Point, bSide: Side): string {
  const [c1, c2] = edgeControls(a, aSide, b, bSide)
  return `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`
}

/** The control points `edgePath` uses, so geometry helpers agree with the drawn curve. */
function edgeControls(a: Point, aSide: Side, b: Point, bSide: Side): [Point, Point] {
  const reach = Math.max(40, Math.min(200, Math.hypot(b.x - a.x, b.y - a.y) / 2))
  const push = (p: Point, side: Side): Point =>
    side === 'right'
      ? { x: p.x + reach, y: p.y }
      : side === 'left'
        ? { x: p.x - reach, y: p.y }
        : side === 'top'
          ? { x: p.x, y: p.y - reach }
          : { x: p.x, y: p.y + reach }
  return [push(a, aSide), push(b, bSide)]
}

/** The point halfway along the curve `edgePath` draws: where an edge label sits. */
export function edgeMidpoint(a: Point, aSide: Side, b: Point, bSide: Side): Point {
  const [c1, c2] = edgeControls(a, aSide, b, bSide)
  // Cubic Bezier at t = 0.5: (P0 + 3 P1 + 3 P2 + P3) / 8.
  return {
    x: (a.x + 3 * c1.x + 3 * c2.x + b.x) / 8,
    y: (a.y + 3 * c1.y + 3 * c2.y + b.y) / 8,
  }
}

/**
 * Triangle points ("x,y x,y x,y") for an arrow head whose tip is at `tip` on a card's
 * `side`. The head points into the card, so on the right side it points left.
 */
export function arrowHeadPoints(tip: Point, side: Side, size = 12): string {
  const half = size / 2
  const pts: Point[] =
    side === 'right'
      ? [tip, { x: tip.x + size, y: tip.y - half }, { x: tip.x + size, y: tip.y + half }]
      : side === 'left'
        ? [tip, { x: tip.x - size, y: tip.y - half }, { x: tip.x - size, y: tip.y + half }]
        : side === 'top'
          ? [tip, { x: tip.x - half, y: tip.y - size }, { x: tip.x + half, y: tip.y - size }]
          : [tip, { x: tip.x - half, y: tip.y + size }, { x: tip.x + half, y: tip.y + size }]
  return pts.map((p) => `${p.x},${p.y}`).join(' ')
}

/** Which ends of an edge show an arrow. JSON Canvas draws one at the end by default. */
export function edgeArrows(e: { fromEnd?: 'none' | 'arrow'; toEnd?: 'none' | 'arrow' }): {
  from: boolean
  to: boolean
} {
  return { from: e.fromEnd === 'arrow', to: e.toEnd !== 'none' }
}

/**
 * Lay page cards out on a grid, the way "Embed my pages as a canvas" does. `columns`
 * defaults to the square root so the result is roughly square. Page order is kept.
 */
export function gridOfPages(
  pageIds: readonly string[],
  opts: { columns?: number; gap?: number; idFor?: (pageId: string, index: number) => string } = {},
): CanvasDoc {
  const ids = pageIds.slice(0, MAX_CANVAS_NODES)
  const columns = Math.max(1, opts.columns ?? Math.ceil(Math.sqrt(ids.length)))
  const gap = opts.gap ?? 40
  const nodes: CanvasNode[] = ids.map((pageId, i) => ({
    id: opts.idFor ? opts.idFor(pageId, i) : `page-${i + 1}`,
    type: 'page',
    pageId,
    x: (i % columns) * (DEFAULT_CARD.width + gap),
    y: Math.floor(i / columns) * (DEFAULT_CARD.height + gap),
    width: DEFAULT_CARD.width,
    height: DEFAULT_CARD.height,
  }))
  return { nodes, edges: [] }
}

/**
 * Lay a page tree out as a canvas: every page is a card, children sit one row below
 * their parent, and each parent has an edge to each child. Used to turn the page
 * tree into a map. Rows are ordered by the input order.
 */
export function treeOfPages(
  pages: readonly { id: string; parentId: string | null }[],
  opts: { gap?: number } = {},
): CanvasDoc {
  const gap = opts.gap ?? 60
  const present = new Set(pages.map((p) => p.id))
  const kids = new Map<string | null, string[]>()
  for (const p of pages) {
    const parent = p.parentId !== null && present.has(p.parentId) ? p.parentId : null
    kids.set(parent, [...(kids.get(parent) ?? []), p.id])
  }
  const nodes: CanvasNode[] = []
  const edges: CanvasEdge[] = []
  let nextColumn = 0
  const seen = new Set<string>()
  // Leaves take the next free column; a parent is centered over its children.
  const place = (id: string, depth: number): number => {
    seen.add(id)
    const children = (kids.get(id) ?? []).filter((c) => !seen.has(c))
    const xs = children.map((c) => place(c, depth + 1))
    const col =
      xs.length > 0 ? ((xs[0] as number) + (xs[xs.length - 1] as number)) / 2 : nextColumn++
    nodes.push({
      id: `page-${id}`,
      type: 'page',
      pageId: id,
      x: Math.round(col * (DEFAULT_CARD.width + gap)),
      y: depth * (DEFAULT_CARD.height + gap),
      width: DEFAULT_CARD.width,
      height: DEFAULT_CARD.height,
    })
    for (const c of children)
      edges.push({
        id: `edge-${id}-${c}`,
        fromNode: `page-${id}`,
        fromSide: 'bottom',
        toNode: `page-${c}`,
        toSide: 'top',
      })
    return col
  }
  for (const root of kids.get(null) ?? []) if (!seen.has(root)) place(root, 0)
  return { nodes: nodes.slice(0, MAX_CANVAS_NODES), edges: edges.slice(0, MAX_CANVAS_EDGES) }
}
