/**
 * The app's canvas model and its mapping to and from JSON Canvas.
 *
 * JSON Canvas files refer to other notes by PATH (`"file": "Projects/Alpha.md"`).
 * Paths change when a page is renamed or moved, so the app does not store paths.
 * Inside the app a node that shows a page holds the page's ID, and a node that
 * shows an attachment holds the attachment's ID. Paths exist only at the edges:
 *
 *   export:  page id  -> archive path   (`toJsonCanvas`)
 *   import:  archive path -> page id    (`fromJsonCanvas`)
 *
 * A file node whose path matches nothing is kept as an `unresolved` node holding
 * the original path, so an import followed by an export does not lose it, and a
 * later import that does contain the target can still resolve it.
 *
 * Edge, text, link and group nodes map one to one.
 */
import {
  MAX_CANVAS_EDGES,
  MAX_CANVAS_NODES,
  MAX_COORD,
  MIN_NODE_SIZE,
  normalizeColor,
  safeCanvasUrl,
  type EdgeEnd,
  type RawCanvas,
  type RawEdge,
  type RawNode,
  type Side,
  type BackgroundStyle,
} from './jsoncanvas'

interface NodeBase {
  id: string
  x: number
  y: number
  width: number
  height: number
  color?: string
}
export type CanvasNode =
  | (NodeBase & { type: 'text'; text: string })
  | (NodeBase & { type: 'page'; pageId: string; subpath?: string })
  | (NodeBase & { type: 'file'; fileId: string })
  | (NodeBase & { type: 'unresolved'; path: string; subpath?: string })
  | (NodeBase & { type: 'link'; url: string })
  | (NodeBase & {
      type: 'group'
      label?: string
      background?: string
      backgroundStyle?: BackgroundStyle
    })
export interface CanvasEdge {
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
export interface CanvasDoc {
  nodes: CanvasNode[]
  edges: CanvasEdge[]
}

export const EMPTY_CANVAS: CanvasDoc = { nodes: [], edges: [] }
/** Default card sizes, matching Obsidian's defaults so imported and new cards look alike. */
export const DEFAULT_CARD = { width: 400, height: 300 }
export const DEFAULT_TEXT_CARD = { width: 250, height: 60 }

// ─── Export ──────────────────────────────────────────────────────────────────

export interface ExportResolvers {
  /** Archive path of a page (with `.md`) or null when the page is not in the export. */
  pagePath(pageId: string): string | null
  /** Archive path of an attachment or null. */
  filePath(fileId: string): string | null
}

/**
 * Convert to JSON Canvas. A page or file that is not in the export (trashed, or a
 * partial export) becomes a text card that says what was there, so nothing silently
 * disappears and the canvas still opens.
 */
export function toJsonCanvas(doc: CanvasDoc, resolve: ExportResolvers): RawCanvas {
  const nodes: RawNode[] = doc.nodes.map((n): RawNode => {
    const base = { id: n.id, x: n.x, y: n.y, width: n.width, height: n.height } as {
      id: string
      x: number
      y: number
      width: number
      height: number
      color?: string
    }
    if (n.color) base.color = n.color
    switch (n.type) {
      case 'text':
        return { ...base, type: 'text', text: n.text }
      case 'link':
        return { ...base, type: 'link', url: n.url }
      case 'group': {
        const g: RawNode = { ...base, type: 'group' }
        if (n.label) g.label = n.label
        if (n.background) g.background = n.background
        if (n.backgroundStyle) g.backgroundStyle = n.backgroundStyle
        return g
      }
      case 'page': {
        const path = resolve.pagePath(n.pageId)
        if (!path) return { ...base, type: 'text', text: '[Page not included in this export]' }
        const f: RawNode = { ...base, type: 'file', file: path }
        if (n.subpath) f.subpath = n.subpath
        return f
      }
      case 'file': {
        const path = resolve.filePath(n.fileId)
        if (!path) return { ...base, type: 'text', text: '[File not included in this export]' }
        return { ...base, type: 'file', file: path }
      }
      case 'unresolved': {
        const f: RawNode = { ...base, type: 'file', file: n.path }
        if (n.subpath) f.subpath = n.subpath
        return f
      }
    }
  })
  const present = new Set(nodes.map((n) => n.id))
  const edges: RawEdge[] = doc.edges
    .filter((e) => present.has(e.fromNode) && present.has(e.toNode))
    .map((e) => ({ ...e }))
  return { nodes, edges }
}

// ─── Import ──────────────────────────────────────────────────────────────────

export interface ImportResolvers {
  /** Page id for an archive path (or null). Called with the path exactly as written in the canvas. */
  pageIdForPath(path: string): string | null
  fileIdForPath(path: string): string | null
}

/** Convert a parsed JSON Canvas into the app model. */
export function fromJsonCanvas(raw: RawCanvas, resolve: ImportResolvers): CanvasDoc {
  const nodes: CanvasNode[] = raw.nodes.map((n): CanvasNode => {
    const base = { id: n.id, x: n.x, y: n.y, width: n.width, height: n.height } as NodeBase
    if (n.color) base.color = n.color
    switch (n.type) {
      case 'text':
        return { ...base, type: 'text', text: n.text }
      case 'link':
        return { ...base, type: 'link', url: n.url }
      case 'group': {
        const g: CanvasNode = { ...base, type: 'group' }
        if (n.label) g.label = n.label
        if (n.background) g.background = n.background
        if (n.backgroundStyle) g.backgroundStyle = n.backgroundStyle
        return g
      }
      case 'file': {
        const pageId = resolve.pageIdForPath(n.file)
        if (pageId) {
          const p: CanvasNode = { ...base, type: 'page', pageId }
          if (n.subpath) p.subpath = n.subpath
          return p
        }
        const fileId = resolve.fileIdForPath(n.file)
        if (fileId) return { ...base, type: 'file', fileId }
        const u: CanvasNode = { ...base, type: 'unresolved', path: n.file }
        if (n.subpath) u.subpath = n.subpath
        return u
      }
    }
  })
  return { nodes, edges: raw.edges.map((e) => ({ ...e })) }
}

// ─── Validation of documents sent by the browser ─────────────────────────────

/**
 * Check a canvas document that arrives from the UI. The JSON Canvas reader is
 * forgiving because files come from elsewhere; this one is strict because the
 * only sender is our own editor, so a malformed document is a bug and is refused
 * with the first problem found.
 */
export function validateCanvasDoc(
  value: unknown,
): { ok: true; doc: CanvasDoc } | { ok: false; error: string } {
  if (typeof value !== 'object' || value === null)
    return { ok: false, error: 'Canvas must be an object' }
  const v = value as { nodes?: unknown; edges?: unknown }
  if (!Array.isArray(v.nodes) || !Array.isArray(v.edges))
    return { ok: false, error: 'Canvas needs nodes and edges lists' }
  if (v.nodes.length > MAX_CANVAS_NODES) return { ok: false, error: 'Too many nodes' }
  if (v.edges.length > MAX_CANVAS_EDGES) return { ok: false, error: 'Too many edges' }
  const ids = new Set<string>()
  const nodes: CanvasNode[] = []
  for (const n of v.nodes as Record<string, unknown>[]) {
    if (typeof n !== 'object' || n === null) return { ok: false, error: 'A node is not an object' }
    const id = n.id
    if (typeof id !== 'string' || id === '' || id.length > 200 || ids.has(id))
      return { ok: false, error: 'Node ids must be unique non-empty strings' }
    ids.add(id)
    for (const k of ['x', 'y'] as const) {
      const c = n[k]
      if (typeof c !== 'number' || !Number.isInteger(c) || Math.abs(c) > MAX_COORD)
        return { ok: false, error: `Node ${k} must be an integer within range` }
    }
    for (const k of ['width', 'height'] as const) {
      const c = n[k]
      if (typeof c !== 'number' || !Number.isInteger(c) || c < MIN_NODE_SIZE || c > 100_000)
        return { ok: false, error: `Node ${k} is out of range` }
    }
    const base = {
      id,
      x: n.x as number,
      y: n.y as number,
      width: n.width as number,
      height: n.height as number,
    } as NodeBase
    if (n.color !== undefined) {
      const color = normalizeColor(n.color)
      if (!color) return { ok: false, error: 'Node color is not valid' }
      base.color = color
    }
    switch (n.type) {
      case 'text':
        if (typeof n.text !== 'string' || n.text.length > 50_000)
          return { ok: false, error: 'Text card text is not valid' }
        nodes.push({ ...base, type: 'text', text: n.text })
        break
      case 'page':
        if (typeof n.pageId !== 'string' || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(n.pageId))
          return { ok: false, error: 'Page card needs a page id' }
        nodes.push({
          ...base,
          type: 'page',
          pageId: n.pageId,
          ...(typeof n.subpath === 'string' && n.subpath.startsWith('#')
            ? { subpath: n.subpath.slice(0, 500) }
            : {}),
        })
        break
      case 'file':
        if (typeof n.fileId !== 'string' || n.fileId.length > 100)
          return { ok: false, error: 'File card needs a file id' }
        nodes.push({ ...base, type: 'file', fileId: n.fileId })
        break
      case 'unresolved':
        if (typeof n.path !== 'string' || n.path.length > 2000)
          return { ok: false, error: 'Unresolved card needs a path' }
        nodes.push({ ...base, type: 'unresolved', path: n.path })
        break
      case 'link':
        if (typeof n.url !== 'string' || !safeCanvasUrl(n.url))
          return { ok: false, error: 'Link card needs an http, https or mailto address' }
        nodes.push({ ...base, type: 'link', url: n.url.slice(0, 4000) })
        break
      case 'group':
        nodes.push({
          ...base,
          type: 'group',
          ...(typeof n.label === 'string' ? { label: n.label.slice(0, 500) } : {}),
        })
        break
      default:
        return { ok: false, error: 'Unknown card type' }
    }
  }
  const edgeIds = new Set<string>()
  const edges: CanvasEdge[] = []
  for (const e of v.edges as Record<string, unknown>[]) {
    if (typeof e !== 'object' || e === null) return { ok: false, error: 'An edge is not an object' }
    if (typeof e.id !== 'string' || e.id === '' || edgeIds.has(e.id))
      return { ok: false, error: 'Edge ids must be unique non-empty strings' }
    edgeIds.add(e.id)
    if (
      typeof e.fromNode !== 'string' ||
      typeof e.toNode !== 'string' ||
      !ids.has(e.fromNode) ||
      !ids.has(e.toNode)
    )
      return { ok: false, error: 'An edge points at a missing card' }
    const edge: CanvasEdge = { id: e.id, fromNode: e.fromNode, toNode: e.toNode }
    const sides = ['top', 'right', 'bottom', 'left']
    if (typeof e.fromSide === 'string' && sides.includes(e.fromSide))
      edge.fromSide = e.fromSide as Side
    if (typeof e.toSide === 'string' && sides.includes(e.toSide)) edge.toSide = e.toSide as Side
    if (e.fromEnd === 'none' || e.fromEnd === 'arrow') edge.fromEnd = e.fromEnd
    if (e.toEnd === 'none' || e.toEnd === 'arrow') edge.toEnd = e.toEnd
    const color = e.color === undefined ? undefined : normalizeColor(e.color)
    if (color) edge.color = color
    if (typeof e.label === 'string') edge.label = e.label.slice(0, 1000)
    edges.push(edge)
  }
  return { ok: true, doc: { nodes, edges } }
}
