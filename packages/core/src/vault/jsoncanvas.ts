/**
 * JSON Canvas 1.0 reader and writer (https://jsoncanvas.org/spec/1.0/).
 *
 * A `.canvas` file is one JSON object with two optional arrays:
 *
 *   nodes: text | file | link | group, each with id, x, y, width, height and an
 *          optional color;
 *   edges: id, fromNode, toNode, optional sides, ends, color and label.
 *
 * Files in the wild are written by Obsidian and by other tools, and are sometimes
 * hand edited, so the reader is forgiving in the way the spec's own wording allows:
 * it keeps every node and edge it can make sense of, reports the ones it cannot,
 * and never throws. A canvas with one bad node is still a canvas.
 *
 * What the reader guarantees about its output (`RawCanvas`):
 *   - every node id and edge id is unique;
 *   - every coordinate is a finite integer inside +/- MAX_COORD;
 *   - every edge points at two nodes that exist;
 *   - sizes are positive;
 *   - counts and text sizes are inside the limits below, so a hostile file cannot
 *     make the page layout or the database row unreasonably large.
 */

export const MAX_CANVAS_NODES = 2000
export const MAX_CANVAS_EDGES = 4000
export const MAX_CANVAS_TEXT = 50_000
export const MAX_COORD = 1_000_000
export const MIN_NODE_SIZE = 20
export const MAX_NODE_SIZE = 100_000
export const MAX_CANVAS_BYTES = 8 * 1024 * 1024

export const SIDES = ['top', 'right', 'bottom', 'left'] as const
export type Side = (typeof SIDES)[number]
export type EdgeEnd = 'none' | 'arrow'
export type BackgroundStyle = 'cover' | 'ratio' | 'repeat'

interface RawNodeBase {
  id: string
  x: number
  y: number
  width: number
  height: number
  /** A preset "1".."6" or a `#rrggbb` hex color. */
  color?: string
}
export type RawNode =
  | (RawNodeBase & { type: 'text'; text: string })
  | (RawNodeBase & { type: 'file'; file: string; subpath?: string })
  | (RawNodeBase & { type: 'link'; url: string })
  | (RawNodeBase & {
      type: 'group'
      label?: string
      background?: string
      backgroundStyle?: BackgroundStyle
    })
export interface RawEdge {
  id: string
  fromNode: string
  fromSide?: Side
  fromEnd?: EdgeEnd
  toNode: string
  toSide?: Side
  toEnd?: EdgeEnd
  color?: string
  label?: string
}
export interface RawCanvas {
  nodes: RawNode[]
  edges: RawEdge[]
}
export interface CanvasIssue {
  severity: 'warning' | 'error'
  message: string
}
export interface ParsedCanvas {
  canvas: RawCanvas
  issues: CanvasIssue[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Colors are a preset digit 1-6 or a hex color. Anything else is dropped. */
export function normalizeColor(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6)
    return String(value)
  if (typeof value !== 'string') return undefined
  const v = value.trim()
  if (/^[1-6]$/.test(v)) return v
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v)
  if (!hex) return undefined
  const digits = hex[1] as string
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((c) => c + c)
          .join('')
      : digits
  return `#${full.toLowerCase()}`
}

function coord(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(-MAX_COORD, Math.min(MAX_COORD, Math.round(value)))
}
function size(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(MIN_NODE_SIZE, Math.min(MAX_NODE_SIZE, Math.round(value)))
}
function str(value: unknown, max: number): string | null {
  return typeof value === 'string' ? value.slice(0, max) : null
}

/** Allow only link schemes that are safe to open from a canvas card. */
export function safeCanvasUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url.trim())
}

/**
 * Read one JSON Canvas document. `source` is the file text. The result is always a
 * usable canvas (possibly empty) plus a list of what was skipped or repaired.
 */
export function parseJsonCanvas(source: string): ParsedCanvas {
  const issues: CanvasIssue[] = []
  const empty: RawCanvas = { nodes: [], edges: [] }
  if (source.length > MAX_CANVAS_BYTES) {
    return { canvas: empty, issues: [{ severity: 'error', message: 'Canvas file is too large' }] }
  }
  let data: unknown
  try {
    data = JSON.parse(source.replace(/^\uFEFF/, ''))
  } catch {
    return {
      canvas: empty,
      issues: [{ severity: 'error', message: 'Canvas file is not valid JSON' }],
    }
  }
  if (!isRecord(data)) {
    return {
      canvas: empty,
      issues: [{ severity: 'error', message: 'Canvas file must be a JSON object' }],
    }
  }
  const nodes: RawNode[] = []
  const ids = new Set<string>()
  let overLimit = false
  const rawNodes = Array.isArray(data.nodes) ? data.nodes : []
  if (data.nodes !== undefined && !Array.isArray(data.nodes))
    issues.push({ severity: 'warning', message: '"nodes" is not a list and was ignored' })
  rawNodes.forEach((n, index) => {
    const where = `node ${index + 1}`
    if (nodes.length >= MAX_CANVAS_NODES) {
      if (!overLimit)
        issues.push({
          severity: 'warning',
          message: `Only the first ${MAX_CANVAS_NODES} nodes were kept`,
        })
      overLimit = true
      return
    }
    if (!isRecord(n)) {
      issues.push({ severity: 'warning', message: `${where} is not an object and was skipped` })
      return
    }
    const id = str(n.id, 200)
    const x = coord(n.x)
    const y = coord(n.y)
    const width = size(n.width)
    const height = size(n.height)
    if (!id || x === null || y === null || width === null || height === null) {
      issues.push({
        severity: 'warning',
        message: `${where} is missing an id, position or size and was skipped`,
      })
      return
    }
    if (ids.has(id)) {
      issues.push({
        severity: 'warning',
        message: `${where} repeats the id "${id}" and was skipped`,
      })
      return
    }
    const base = { id, x, y, width, height } as RawNodeBase
    const color = normalizeColor(n.color)
    if (color) base.color = color
    let node: RawNode | null = null
    switch (n.type) {
      case 'text': {
        node = { ...base, type: 'text', text: str(n.text, MAX_CANVAS_TEXT) ?? '' }
        break
      }
      case 'file': {
        const file = str(n.file, 2000)
        if (file) {
          node = { ...base, type: 'file', file }
          const sub = str(n.subpath, 500)
          if (sub && sub.startsWith('#')) node.subpath = sub
        }
        break
      }
      case 'link': {
        const url = str(n.url, 4000)
        if (url !== null) node = { ...base, type: 'link', url }
        break
      }
      case 'group': {
        node = { ...base, type: 'group' }
        const label = str(n.label, 500)
        if (label) node.label = label
        const bg = str(n.background, 2000)
        if (bg) node.background = bg
        if (
          n.backgroundStyle === 'cover' ||
          n.backgroundStyle === 'ratio' ||
          n.backgroundStyle === 'repeat'
        )
          node.backgroundStyle = n.backgroundStyle
        break
      }
      default:
        issues.push({
          severity: 'warning',
          message: `${where} has an unknown type and was skipped`,
        })
        return
    }
    if (!node) {
      issues.push({ severity: 'warning', message: `${where} is incomplete and was skipped` })
      return
    }
    ids.add(id)
    nodes.push(node)
  })
  const keptNodes = nodes
  const edges: RawEdge[] = []
  const edgeIds = new Set<string>()
  const rawEdges = Array.isArray(data.edges) ? data.edges : []
  if (data.edges !== undefined && !Array.isArray(data.edges))
    issues.push({ severity: 'warning', message: '"edges" is not a list and was ignored' })
  rawEdges.forEach((e, index) => {
    const where = `edge ${index + 1}`
    if (edges.length >= MAX_CANVAS_EDGES) return
    if (!isRecord(e)) {
      issues.push({ severity: 'warning', message: `${where} is not an object and was skipped` })
      return
    }
    const id = str(e.id, 200)
    const from = str(e.fromNode, 200)
    const to = str(e.toNode, 200)
    if (!id || !from || !to) {
      issues.push({ severity: 'warning', message: `${where} is incomplete and was skipped` })
      return
    }
    if (!ids.has(from) || !ids.has(to)) {
      issues.push({
        severity: 'warning',
        message: `${where} points at a node that does not exist and was skipped`,
      })
      return
    }
    if (edgeIds.has(id)) {
      issues.push({
        severity: 'warning',
        message: `${where} repeats the id "${id}" and was skipped`,
      })
      return
    }
    edgeIds.add(id)
    const edge: RawEdge = { id, fromNode: from, toNode: to }
    if ((SIDES as readonly unknown[]).includes(e.fromSide)) edge.fromSide = e.fromSide as Side
    if ((SIDES as readonly unknown[]).includes(e.toSide)) edge.toSide = e.toSide as Side
    if (e.fromEnd === 'none' || e.fromEnd === 'arrow') edge.fromEnd = e.fromEnd
    if (e.toEnd === 'none' || e.toEnd === 'arrow') edge.toEnd = e.toEnd
    const color = normalizeColor(e.color)
    if (color) edge.color = color
    const label = str(e.label, 1000)
    if (label) edge.label = label
    edges.push(edge)
  })
  return { canvas: { nodes: keptNodes, edges }, issues }
}

/**
 * Write a canvas the way Obsidian does: tab indented, `nodes` before `edges`,
 * keys in the spec's order. Reproducible output keeps exports diff friendly.
 */
export function serializeJsonCanvas(canvas: RawCanvas): string {
  const nodeKeys = ['id', 'type', 'x', 'y', 'width', 'height', 'color']
  const ordered = (node: RawNode) => {
    const record = node as unknown as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const k of nodeKeys) if (record[k] !== undefined) out[k] = record[k]
    for (const k of Object.keys(record).sort()) if (!Object.hasOwn(out, k)) out[k] = record[k]
    return out
  }
  return (
    JSON.stringify({ nodes: canvas.nodes.map(ordered), edges: canvas.edges }, null, '\t') + '\n'
  )
}
