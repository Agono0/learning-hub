/**
 * Style resolution (VTB-120): merge a node's layers into one set of values.
 *
 * Layers are `kindDefault` layers for the node's kind first, then the node's
 * `styleRefs` in listed order. For one property the winner is chosen by, in
 * order: the most specific matching breakpoint, the state (a matching
 * non-default state beats default), the later layer, the later declaration.
 * So a phone-base value in a late layer never beats a tablet value from an
 * early layer, and reordering layers changes the result only inside the same
 * breakpoint and state. The function is pure and deterministic.
 */
import { cascadeOrder, breakpointMatches } from './breakpoints'
import type { Declaration, StyleLayer, StyleState, StyleValue, TemplateDocument } from './schema'

export interface StyleContext {
  /** Width of the template container in CSS px (VTB-130 rule 6). */
  width: number
  /** Interaction state to resolve for. Default state always applies. */
  state?: StyleState
}

export type ResolvedStyle = Record<string, StyleValue | StyleValue[]>

function layersFor(doc: TemplateDocument, nodeId: string): StyleLayer[] {
  const node = doc.nodes[nodeId]
  if (!node) return []
  const defaults = Object.values(doc.styleLayers)
    .filter((l) => l.type === 'kindDefault' && l.kind === node.kind)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const refs = node.styleRefs.map((r) => doc.styleLayers[r]).filter((l): l is StyleLayer => !!l)
  return [...defaults, ...refs]
}

export interface WinningDeclaration {
  value: Declaration['value']
  /** The layer whose declaration won the property (VTB-241 rule 6). */
  layerId: string
  layerType: StyleLayer['type']
  /** Token display name, for a token layer. */
  layerName?: string
  /** The breakpoint the winning value is declared on, or the base breakpoint id. */
  breakpoint?: string
  state: StyleState
  /** True when the winning value points at a token the document does not define. */
  missingToken: boolean
}

/**
 * The declaration that wins each property, with the layer and breakpoint it came
 * from. `resolveNodeStyle` is this map with the provenance dropped, so the
 * effective style and its explanation can never disagree.
 */
export function winningDeclarations(
  doc: TemplateDocument,
  nodeId: string,
  ctx: StyleContext,
): Map<string, WinningDeclaration> {
  const order = cascadeOrder(doc.breakpoints)
  const baseId = order.find((b) => b.condition.type === 'none')?.id
  const rank = new Map(order.map((b, i) => [b.id, i]))
  const matching = new Set(order.filter((b) => breakpointMatches(b, ctx.width)).map((b) => b.id))
  const state = ctx.state ?? 'default'

  type Best = { key: [number, number, number, number]; win: WinningDeclaration }
  const best = new Map<string, Best>()
  const layers = layersFor(doc, nodeId)
  layers.forEach((layer, li) => {
    layer.declarations.forEach((d, di) => {
      const bp = d.breakpoint ?? baseId
      if (bp !== undefined && !matching.has(bp)) return
      const dstate = d.state ?? 'default'
      if (dstate !== 'default' && dstate !== state) return
      const key: Best['key'] = [
        bp === undefined ? 0 : (rank.get(bp) ?? 0),
        dstate === 'default' ? 0 : 1,
        li,
        di,
      ]
      const cur = best.get(d.property)
      if (!cur || compare(key, cur.key) > 0)
        best.set(d.property, {
          key,
          win: {
            value: d.value,
            layerId: layer.id,
            layerType: layer.type,
            ...(layer.name ? { layerName: layer.name } : {}),
            ...(bp ? { breakpoint: bp } : {}),
            state: dstate,
            missingToken:
              !Array.isArray(d.value) &&
              d.value.type === 'token' &&
              doc.tokens[d.value.ref] === undefined,
          },
        })
    })
  })
  const out = new Map<string, WinningDeclaration>()
  for (const k of [...best.keys()].sort()) out.set(k, (best.get(k) as Best).win)
  return out
}

export function resolveNodeStyle(
  doc: TemplateDocument,
  nodeId: string,
  ctx: StyleContext,
): ResolvedStyle {
  const out: ResolvedStyle = {}
  for (const [property, win] of winningDeclarations(doc, nodeId, ctx)) out[property] = win.value
  return out
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
  return 0
}

/** Which nodes use a token layer. Deleting a token in use is refused with this list. */
export function nodesUsingLayer(doc: TemplateDocument, layerId: string): string[] {
  return Object.values(doc.nodes)
    .filter((n) => n.styleRefs.includes(layerId))
    .map((n) => n.id)
    .sort()
}

export type DeleteTokenResult =
  { ok: true; doc: TemplateDocument } | { ok: false; inUseBy: string[] }

/** Delete a token layer unless a node still references it (rule 7). */
export function deleteToken(doc: TemplateDocument, layerId: string): DeleteTokenResult {
  const layer = doc.styleLayers[layerId]
  if (!layer || layer.type !== 'token') return { ok: true, doc }
  const used = nodesUsingLayer(doc, layerId)
  if (used.length > 0) return { ok: false, inUseBy: used }
  const next = structuredClone(doc)
  delete next.styleLayers[layerId]
  for (const [name, lid] of Object.entries(next.tokens))
    if (lid === layerId) delete next.tokens[name]
  return { ok: true, doc: next }
}

function channelCss(space: 'srgb' | 'hsl', c: number[], alpha: number): string {
  if (space === 'srgb') {
    const [r, g, b] = c.map((x) => Math.round(Math.min(255, Math.max(0, x))))
    return alpha === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`
  }
  const [h, s, l] = c
  return alpha === 1 ? `hsl(${h} ${s}% ${l}%)` : `hsl(${h} ${s}% ${l}% / ${alpha})`
}

const UNIT_CSS: Record<string, string> = {
  px: 'px',
  rem: 'rem',
  em: 'em',
  percent: '%',
  vw: 'vw',
  vh: 'vh',
  fr: 'fr',
}

/**
 * Print a typed value as CSS. Tokens print as a `var()` of the app custom
 * property (never user text); assets print as a template asset reference the
 * renderer resolves, so no remote URL can appear.
 */
export function valueToCss(v: StyleValue | StyleValue[]): string {
  if (Array.isArray(v)) return v.map((x) => valueToCss(x)).join(', ')
  switch (v.type) {
    case 'length':
      return v.number === 0 ? '0' : `${v.number}${UNIT_CSS[v.unit]}`
    case 'number':
      return String(v.number)
    case 'color':
      return channelCss(v.space, v.channels, v.alpha)
    case 'keyword':
      return v.name
    case 'token':
      return `var(--${v.ref.replace(/[^A-Za-z0-9_-]/g, '-')})`
    case 'font':
      return `var(--tpl-font-${v.id})`
    case 'asset':
      return `var(--tpl-asset-${v.hash.slice(0, 16)})`
    case 'gradient':
      return `linear-gradient(${v.angle}deg, ${v.stops
        .map((s) => `${channelCss(s.color.space, s.color.channels, 1)} ${Math.round(s.at * 100)}%`)
        .join(', ')})`
    case 'shadow':
      return `${v.x}px ${v.y}px ${v.blur}px ${v.spread}px ${channelCss(v.color.space, v.color.channels, 1)}`
  }
}

export function resolvedToCss(style: ResolvedStyle): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(style)) out[k] = valueToCss(v)
  return out
}
