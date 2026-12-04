/**
 * Dependency-free mermaid subset for the live preview (PR-A, lane IDE).
 *
 * PR-A adds no dependency, so mermaid code blocks render through this small
 * renderer instead of the mermaid package. The supported subset, deliberately
 * documented and tested:
 *
 *  - flowchart / graph with direction TB (alias TD), BT, LR or RL
 *      nodes:   A, A[label], A(label), A{label}, with "quoted labels"
 *      edges:   A --> B, A -- text --> B, A -->|text| B, A -.-> B, A ==> B,
 *               chains A --> B --> C, several statements per line via `;`
 *  - sequenceDiagram
 *      actors:    participant A, participant A as Label (first mention also
 *                 registers an actor)
 *      messages:  A->>B: text (solid arrow), A-->>B: text (dotted arrow),
 *                 A->B: text (solid line), A-->B: text (dotted line),
 *                 self messages A->>A: text
 *
 * Everything else (class, state, gantt, pie, er, note/loop/alt in sequence
 * diagrams, subgraphs, styling) reports `{ kind: 'unsupported' }` with a
 * reason. This module never throws: any parse trouble degrades to unsupported
 * so the renderer can show the code with a note.
 *
 * Output is a positioned model (coordinates, sizes); drawing SVG is the web
 * renderer's job. All measuring uses code points, not UTF-16 units or bytes,
 * so Arabic labels size correctly.
 */
export type MermaidDirection = 'TB' | 'BT' | 'LR' | 'RL'
export type MermaidNodeShape = 'rect' | 'rounded' | 'diamond'
export type MermaidEdgeStyle = 'solid' | 'dotted' | 'thick'

export interface MermaidNode {
  id: string
  label: string
  shape: MermaidNodeShape
  x: number
  y: number
  w: number
  h: number
}

export interface MermaidEdge {
  from: string
  to: string
  label: string | null
  style: MermaidEdgeStyle
  /** Polyline the edge follows (center of the source boundary to the target). */
  points: Array<{ x: number; y: number }>
}

export interface MermaidFlowchart {
  kind: 'flowchart'
  direction: MermaidDirection
  nodes: MermaidNode[]
  edges: MermaidEdge[]
  width: number
  height: number
}

export interface MermaidSequenceActor {
  id: string
  label: string
  /** Center x of the actor's lifeline. */
  x: number
  w: number
}

export interface MermaidSequenceMessage {
  from: string
  to: string
  text: string
  style: 'solid-arrow' | 'dotted-arrow' | 'solid-line' | 'dotted-line'
  /** Center y of the message row. */
  y: number
}

export interface MermaidSequence {
  kind: 'sequence'
  actors: MermaidSequenceActor[]
  messages: MermaidSequenceMessage[]
  width: number
  height: number
}

export interface MermaidUnsupported {
  kind: 'unsupported'
  reason: string
}

export type MermaidModel = MermaidFlowchart | MermaidSequence | MermaidUnsupported

const HEADER_FLOW = /^(?:flowchart|graph)\s+(TB|TD|BT|LR|RL)\b/
const HEADER_SEQ = /^sequenceDiagram\b/
const KNOWN_UNSUPPORTED =
  /^(classDiagram|stateDiagram|stateDiagram-v2|gantt|pie|erDiagram|journey|gitGraph|mindmap|timeline|quadrantChart|requirementDiagram|C4Context|sankey-beta|xychart-beta|block-beta|packet-beta|architecture-beta|kanban)\b/

function codePoints(s: string): number {
  return [...s].length
}

/** Strip one pair of surrounding quotes, keeping any inner quotes. */
function unquote(s: string): string {
  const t = s.trim()
  return t.length >= 2 && t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1) : t
}

interface RawNode {
  id: string
  label: string
  shape: MermaidNodeShape
}

interface RawEdge {
  from: string
  to: string
  label: string | null
  style: MermaidEdgeStyle
}

/**
 * Read the node token at the start of s: id characters, then an optional
 * bracket part `[..]`, `(..)` or `{..}`. Returns the token and its length.
 */
function scanNodeToken(s: string): { node: RawNode; len: number } | null {
  const lead = /^\s*/.exec(s)![0].length
  const id = /^([A-Za-z0-9_؀-ۿ][^\s[\]{}();|>-]*)/.exec(s.slice(lead))
  if (!id) return null
  let i = lead + id[1].length
  let label: string | undefined
  let shape: RawNode['shape'] = 'rect'
  const open = s[i]
  const closer = open === '[' ? ']' : open === '(' ? ')' : open === '{' ? '}' : null
  if (closer) {
    const end = s.indexOf(closer, i + 1)
    if (end < 0) return null
    label = s.slice(i + 1, end)
    shape = open === '[' ? 'rect' : open === '(' ? 'rounded' : 'diamond'
    i = end + 1
  }
  return {
    node: { id: id[1], label: label !== undefined ? unquote(label) : id[1], shape },
    len: i,
  }
}

/** Split a line into statements on `;`, ignoring semicolons inside quotes and brackets. */
function splitStatements(line: string): string[] {
  const out: string[] = []
  let current = ''
  let quote = false
  const brackets: string[] = []
  for (const ch of line) {
    if (ch === '"' && brackets.length > 0) quote = !quote
    if (!quote) {
      const close = brackets[brackets.length - 1]
      if (close && ch === close) brackets.pop()
      else if (ch === '[') brackets.push(']')
      else if (ch === '(') brackets.push(')')
      else if (ch === '{') brackets.push('}')
    }
    if (ch === ';' && !quote && brackets.length === 0) {
      out.push(current)
      current = ''
    } else current += ch
  }
  out.push(current)
  return out
}

interface ScannedLink {
  style: MermaidEdgeStyle
  label: string | null
  len: number
}

/**
 * Read the link at the start of s: an opener (`--`, `-.` or `==`), optional
 * label text up to the closer (`>` for `--` and `==`, `->` for `-.`), then an
 * optional `|label|`. Label dashes next to the arrows are trimmed, so both
 * `A -- yes --> B` and `A -.-> B` come out clean.
 */
function scanLink(s: string): ScannedLink | null {
  let i = 0
  while (i < s.length && /\s/.test(s[i])) i++
  let style: MermaidEdgeStyle
  if (s.startsWith('-.', i)) {
    style = 'dotted'
    i += 2
  } else if (s.startsWith('--', i)) {
    style = 'solid'
    i += 2
  } else if (s.startsWith('==', i)) {
    style = 'thick'
    i += 2
  } else return null
  // Label text runs to the first `>`; for dotted links the closer is `->`.
  const gt = s.indexOf('>', i)
  if (gt < 0) return null
  let label = s.slice(i, gt)
  i = gt + 1
  // The arrow proper: strip the dashes that belong to the link from the label.
  label = label.replace(/^-+/, '').replace(/[\s-]+$/, '')
  // Optional pipe label right after the arrow.
  let j = i
  while (j < s.length && /\s/.test(s[j])) j++
  if (s[j] === '|') {
    const end = s.indexOf('|', j + 1)
    if (end >= 0) {
      label = s.slice(j + 1, end).trim()
      i = end + 1
    }
  }
  const clean = unquote(label.trim())
  return { style, label: clean === '' ? null : clean, len: i }
}

/**
 * Split a flowchart statement into a chain of nodes and edges.
 * Returns null when the statement is not node/edge syntax (comments handled by caller).
 */
function parseFlowStatement(
  stmt: string,
  nodes: Map<string, RawNode>,
  edges: RawEdge[],
): 'ok' | 'skip' | 'bad' {
  const s = stmt.trim()
  if (s === '' || s.startsWith('%%')) return 'skip'
  if (/^(subgraph|end|style|class|classDef|linkStyle|click|direction)\b/.test(s)) return 'bad'

  let rest = s
  const first = scanNodeToken(rest)
  if (!first) return 'bad'
  rest = rest.slice(first.len)
  let current = first.node
  const register = (n: RawNode) => {
    // A later explicit shape or label wins over a bare-id mention.
    if (!nodes.has(n.id) || n.label !== n.id) nodes.set(n.id, n)
  }
  register(current)

  while (rest.trim() !== '') {
    const link = scanLink(rest)
    if (!link) return 'bad'
    rest = rest.slice(link.len)
    const scanned = scanNodeToken(rest)
    if (!scanned) return 'bad'
    rest = rest.slice(scanned.len)
    register(scanned.node)
    edges.push({ from: current.id, to: scanned.node.id, label: link.label, style: link.style })
    current = scanned.node
  }
  return 'ok'
}

function layoutFlow(
  direction: MermaidDirection,
  nodes: Map<string, RawNode>,
  edges: RawEdge[],
): MermaidFlowchart {
  // Longest-path layering from the sources; cycles fall back to mention order.
  const order = [...nodes.keys()]
  const layer = new Map<string, number>(order.map((id) => [id, 0]))
  for (let pass = 0; pass < order.length; pass++) {
    let moved = false
    for (const e of edges) {
      if (e.from === e.to) continue
      const want = (layer.get(e.from) ?? 0) + 1
      if ((layer.get(e.to) ?? 0) < want) {
        layer.set(e.to, want)
        moved = true
      }
    }
    if (!moved) break
  }
  const maxLayer = Math.max(0, ...layer.values())
  const layers: string[][] = Array.from({ length: maxLayer + 1 }, () => [])
  for (const id of order) layers[layer.get(id) ?? 0].push(id)

  const horizontal = direction === 'LR' || direction === 'RL'
  const NODE_H = 36
  const LAYER_GAP = 72
  const SIBLING_GAP = 32
  const PAD = 16

  const size = new Map<string, { w: number; h: number }>()
  for (const [id, n] of nodes) {
    const w = Math.max(56, codePoints(n.label) * 8 + 28)
    const h = n.shape === 'diamond' ? NODE_H + 24 : NODE_H
    size.set(id, { w: n.shape === 'diamond' ? w + 24 : w, h })
  }

  // Along-axis offsets per layer, then cross-axis stacking in mention order.
  const alongMax = layers.map((ids) =>
    Math.max(0, ...ids.map((id) => (horizontal ? size.get(id)!.w : size.get(id)!.h))),
  )
  const alongStart: number[] = []
  let acc = PAD
  for (let l = 0; l <= maxLayer; l++) {
    alongStart.push(acc)
    acc += alongMax[l] + LAYER_GAP
  }
  const crossTotals = layers.map((ids) => {
    let total = 0
    for (const id of ids) total += (horizontal ? size.get(id)!.h : size.get(id)!.w) + SIBLING_GAP
    return Math.max(0, total - SIBLING_GAP)
  })
  const crossMax = Math.max(0, ...crossTotals)

  const out: MermaidNode[] = []
  for (let l = 0; l <= maxLayer; l++) {
    let cross = PAD + (crossMax - crossTotals[l]) / 2
    for (const id of layers[l]) {
      const { w, h } = size.get(id)!
      const along = alongStart[l]
      const x = horizontal ? along : cross
      const y = horizontal ? cross : along
      out.push({ id, label: nodes.get(id)!.label, shape: nodes.get(id)!.shape, x, y, w, h })
      cross += (horizontal ? h : w) + SIBLING_GAP
    }
  }
  if (direction === 'BT' || direction === 'RL') {
    // Mirror along the main axis so the flow reads source to target.
    const total = acc - LAYER_GAP + PAD
    for (const n of out) {
      if (horizontal) n.x = total - n.x - n.w
      else n.y = total - n.y - n.h
    }
  }

  const byId = new Map(out.map((n) => [n.id, n]))
  /**
   * Where the line from a node's centre leaves its box. An edge drawn centre to centre runs
   * through the box it ends in, so a stacked flowchart shows the arrow crossing the target's own
   * label; stopping at the border keeps the words clear.
   */
  const borderPoint = (n: MermaidNode, towards: { x: number; y: number }) => {
    const cx = n.x + n.w / 2
    const cy = n.y + n.h / 2
    const dx = towards.x - cx
    const dy = towards.y - cy
    if (dx === 0 && dy === 0) return { x: cx, y: cy }
    const sx = dx === 0 ? Number.POSITIVE_INFINITY : n.w / 2 / Math.abs(dx)
    const sy = dy === 0 ? Number.POSITIVE_INFINITY : n.h / 2 / Math.abs(dy)
    const s = Math.min(sx, sy)
    return { x: cx + dx * s, y: cy + dy * s }
  }
  const outEdges: MermaidEdge[] = edges.map((e) => {
    const a = byId.get(e.from)!
    const b = byId.get(e.to)!
    const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 }
    const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
    const p1 = borderPoint(a, bc)
    const p2 = borderPoint(b, ac)
    return { from: e.from, to: e.to, label: e.label, style: e.style, points: [p1, p2] }
  })

  const alongTotal = acc - LAYER_GAP + PAD
  const crossTotal = crossMax + 2 * PAD
  const width = horizontal ? alongTotal : crossTotal
  const height = horizontal ? crossTotal : alongTotal
  return {
    kind: 'flowchart',
    direction,
    nodes: out,
    edges: outEdges,
    width: Math.ceil(width),
    height: Math.ceil(height),
  }
}

const PARTICIPANT_RE = /^participant\s+([A-Za-z0-9_؀-ۿ][^\s:]*)(?:\s+as\s+(.+))?$/
const MESSAGE_RE =
  /^([A-Za-z0-9_؀-ۿ][^\s:>-]*)\s*(-->>|->>|-->|->)\s*([A-Za-z0-9_؀-ۿ][^\s:]*)\s*:\s*(.*)$/

function parseSequence(lines: string[]): MermaidModel {
  const actors: RawNode[] = []
  const actorIds = new Set<string>()
  const messages: Array<{
    from: string
    to: string
    text: string
    style: MermaidSequenceMessage['style']
  }> = []
  const addActor = (id: string, label?: string) => {
    if (!actorIds.has(id)) {
      actorIds.add(id)
      actors.push({ id, label: label ?? id, shape: 'rect' })
    } else if (label) {
      const a = actors.find((x) => x.id === id)!
      a.label = label
    }
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (line === '' || line.startsWith('%%')) continue
    const p = PARTICIPANT_RE.exec(line)
    if (p) {
      addActor(p[1], p[2] ? unquote(p[2]) : undefined)
      continue
    }
    const m = MESSAGE_RE.exec(line)
    if (m) {
      addActor(m[1])
      addActor(m[3])
      const style: MermaidSequenceMessage['style'] =
        m[2] === '->>'
          ? 'solid-arrow'
          : m[2] === '-->>'
            ? 'dotted-arrow'
            : m[2] === '->'
              ? 'solid-line'
              : 'dotted-line'
      messages.push({ from: m[1], to: m[3], text: m[4], style })
      continue
    }
    return {
      kind: 'unsupported',
      reason: `sequence line not in the supported subset: ${line.slice(0, 40)}`,
    }
  }
  if (actors.length === 0)
    return { kind: 'unsupported', reason: 'sequence diagram has no participants' }

  const PAD = 16
  const ACTOR_H = 32
  const ROW_H = 44
  let x = PAD
  const laidActors: MermaidSequenceActor[] = actors.map((a) => {
    const w = Math.max(64, codePoints(a.label) * 8 + 24)
    const placed = { id: a.id, label: a.label, x: x + w / 2, w }
    x += w + 56
    return placed
  })
  const laidMessages: MermaidSequenceMessage[] = messages.map((m, i) => ({
    ...m,
    y: PAD + ACTOR_H + 24 + i * ROW_H + ROW_H / 2,
  }))
  return {
    kind: 'sequence',
    actors: laidActors,
    messages: laidMessages,
    width: Math.ceil(x - 56 + PAD),
    height: Math.ceil(PAD + ACTOR_H + 24 + messages.length * ROW_H + PAD),
  }
}

/**
 * Parse and lay out mermaid source. Never throws; unsupported or malformed input
 * comes back as `{ kind: 'unsupported', reason }`.
 */
export function renderMermaidLite(source: string): MermaidModel {
  try {
    const lines = source.replace(/\r\n?/g, '\n').split('\n')
    const first = lines.find((l) => l.trim() !== '' && !l.trim().startsWith('%%'))?.trim() ?? ''
    if (HEADER_SEQ.test(first)) {
      const start = lines.findIndex((l) => l.trim() === first || HEADER_SEQ.test(l.trim()))
      return parseSequence(lines.slice(start + 1))
    }
    const flow = HEADER_FLOW.exec(first)
    if (flow) {
      const direction: MermaidDirection = flow[1] === 'TD' ? 'TB' : (flow[1] as MermaidDirection)
      const start = lines.findIndex((l) => HEADER_FLOW.test(l.trim()))
      const nodes = new Map<string, RawNode>()
      const edges: RawEdge[] = []
      for (const raw of lines.slice(start + 1)) {
        for (const stmt of splitStatements(raw)) {
          const r = parseFlowStatement(stmt, nodes, edges)
          if (r === 'bad')
            return {
              kind: 'unsupported',
              reason: `flowchart statement not in the supported subset: ${stmt.trim().slice(0, 40)}`,
            }
        }
      }
      if (nodes.size === 0) return { kind: 'unsupported', reason: 'flowchart has no nodes' }
      return layoutFlow(direction, nodes, edges)
    }
    const other = KNOWN_UNSUPPORTED.exec(first)
    if (other) return { kind: 'unsupported', reason: `${other[1]} is not in the supported subset` }
    return {
      kind: 'unsupported',
      reason: 'no supported diagram header (flowchart or sequenceDiagram)',
    }
  } catch (err) {
    return {
      kind: 'unsupported',
      reason: `parse failed: ${err instanceof Error ? err.message : String(err)}`,
    }
  }
}
