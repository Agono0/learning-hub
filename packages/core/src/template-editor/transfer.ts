/**
 * Copy and paste between pages and templates (VTB-250 rule 3). A payload carries the
 * selected subtrees with their local styles, the tokens and assets they use, their
 * bindings and the variables scoped inside them. Ids are rewritten on paste; a
 * variable the target lacks is reported, never guessed.
 */
import { parseTemplateDocument, type TemplateDocument } from '../template-doc'
import type { PatchOp } from './patch'
import { newNodeId } from '../template-doc/schema'

export const TRANSFER_VERSION = 1

export interface TransferPayload {
  transfer: number
  nodes: Record<string, unknown>
  styleLayers: Record<string, unknown>
  tokens: Record<string, string>
  variables: Record<string, unknown>
  bindings: Record<string, unknown>
  assets: Record<string, unknown>
  /** Root node ids of the copied subtrees, in page order. */
  roots: string[]
}

/** Nodes in a subtree, root first, children in order. */
function subtree(doc: TemplateDocument, id: string, out: string[] = []): string[] {
  if (out.includes(id)) return out
  out.push(id)
  for (const c of doc.nodes[id]?.children ?? []) subtree(doc, c, out)
  return out
}

/** Everything a copy needs for the given nodes, deduplicated across subtrees. */
export function copyNodes(doc: TemplateDocument, ids: readonly string[]): TransferPayload {
  const nodeIds: string[] = []
  for (const id of ids) for (const n of subtree(doc, id)) if (!nodeIds.includes(n)) nodeIds.push(n)
  const set = new Set(nodeIds)
  const nodes: Record<string, unknown> = {}
  for (const id of nodeIds) nodes[id] = doc.nodes[id]

  const styleLayers: Record<string, unknown> = {}
  const tokens: Record<string, string> = {}
  for (const [lid, layer] of Object.entries(doc.styleLayers)) {
    if (layer.type === 'local' && layer.nodeId && set.has(layer.nodeId)) {
      styleLayers[lid] = layer
      for (const d of layer.declarations) {
        const values = Array.isArray(d.value) ? d.value : [d.value]
        for (const v of values) {
          if (v.type === 'token' && doc.tokens[v.ref] !== undefined)
            tokens[v.ref] = doc.tokens[v.ref]
        }
      }
    }
  }

  const variables: Record<string, unknown> = {}
  for (const [vid, v] of Object.entries(doc.variables)) if (set.has(v.scope)) variables[vid] = v

  const bindings: Record<string, unknown> = {}
  for (const [bid, b] of Object.entries(doc.bindings)) if (set.has(b.nodeId)) bindings[bid] = b

  const assets: Record<string, unknown> = {}
  for (const id of nodeIds) {
    const assetId = (doc.nodes[id].props as Record<string, unknown>).asset
    if (typeof assetId === 'string' && doc.assets[assetId]) assets[assetId] = doc.assets[assetId]
  }

  return {
    transfer: TRANSFER_VERSION,
    nodes,
    styleLayers,
    tokens,
    variables,
    bindings,
    assets,
    roots: ids.filter((id) => doc.nodes[id] !== undefined),
  }
}

export interface PasteResult {
  doc: TemplateDocument
  /** Variables the payload's bindings read that the target does not have. */
  missingVariables: string[]
  pasted: string[]
}

export type PasteOutcome =
  { ok: true; result: PasteResult } | { ok: false; reason: 'invalid' | 'too-large' | 'no-root' }

/**
 * Apply a payload under `parentId` at `index`. The payload is validated as data first
 * (VTB-250 rule 4), ids are rewritten, and a variable the target lacks is listed.
 * Passing `acceptMissingVariables` drops those bindings instead of failing.
 */
export function pasteNodes(
  target: TemplateDocument,
  payload: unknown,
  opts: {
    parentId: string
    index: number
    random?: () => number
    acceptMissingVariables?: boolean
  },
): PasteOutcome {
  const p = payload as Partial<TransferPayload> | null
  if (!p || typeof p !== 'object' || !p.nodes || !Array.isArray(p.roots)) {
    return { ok: false, reason: 'invalid' }
  }
  if (p.transfer !== TRANSFER_VERSION) return { ok: false, reason: 'invalid' }
  if (p.roots.length === 0 || !target.nodes[opts.parentId]) return { ok: false, reason: 'no-root' }

  const random = opts.random ?? Math.random
  const existing = Object.keys(target.nodes).length + Object.keys(p.nodes).length
  if (existing > 20000) return { ok: false, reason: 'too-large' }

  // Fresh ids for every copied record; the map keeps relative structure.
  const taken = new Set(Object.keys(target.nodes))
  const idMap = new Map<string, string>()
  for (const id of Object.keys(p.nodes)) {
    let next = newNodeId(random)
    // A weak random source could collide with an id already in the target; never reuse one.
    while (taken.has(next)) next = newNodeId(random)
    taken.add(next)
    idMap.set(id, next)
  }
  const fresh = (id: string): string => idMap.get(id) ?? id

  const nodes: Record<string, unknown> = {}
  for (const [id, raw] of Object.entries(p.nodes)) {
    const node = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
    node.id = fresh(id)
    if (Array.isArray(node.children)) node.children = node.children.map((c) => fresh(String(c)))
    nodes[fresh(id)] = node
  }

  const styleLayers: Record<string, unknown> = {}
  for (const raw of Object.values(p.styleLayers ?? {})) {
    const layer = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
    layer.id = newNodeId(random)
    if (typeof layer.nodeId === 'string') layer.nodeId = fresh(layer.nodeId)
    styleLayers[String(layer.id)] = layer
  }

  const variables: Record<string, unknown> = {}
  const varMap = new Map<string, string>()
  for (const [vid, raw] of Object.entries(p.variables ?? {})) {
    const v = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
    v.id = newNodeId(random)
    if (typeof v.scope === 'string') v.scope = fresh(v.scope)
    varMap.set(vid, String(v.id))
    variables[String(v.id)] = v
  }

  const missingVariables: string[] = []
  const bindings: Record<string, unknown> = {}
  for (const [, raw] of Object.entries(p.bindings ?? {})) {
    const b = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
    const expr = JSON.stringify(b.expr ?? null).replace(
      /"id":"([A-Za-z0-9_-]+)"/g,
      (m, id: string) => (varMap.has(id) ? `"id":"${varMap.get(id)}"` : m),
    )
    const usesMissing = [
      ...JSON.stringify(b.expr ?? null).matchAll(/"op":"var","id":"([A-Za-z0-9_-]+)"/g),
    ]
      .map((m) => m[1])
      .filter((id) => !varMap.has(id) && !Object.values(target.variables).some((v) => v.id === id))
    for (const id of usesMissing) if (!missingVariables.includes(id)) missingVariables.push(id)
    if (usesMissing.length > 0 && !opts.acceptMissingVariables) continue
    if (usesMissing.length > 0) continue
    b.id = newNodeId(random)
    if (typeof b.nodeId === 'string') b.nodeId = fresh(b.nodeId)
    b.expr = JSON.parse(expr)
    bindings[String(b.id)] = b
  }
  if (missingVariables.length > 0 && !opts.acceptMissingVariables) {
    return { ok: false, reason: 'invalid' }
  }

  const pasted = p.roots.map((r) => fresh(r))
  const parent = target.nodes[opts.parentId]
  const children = [...parent.children]
  children.splice(Math.min(Math.max(opts.index, 0), children.length), 0, ...pasted)

  const doc: TemplateDocument = {
    ...target,
    nodes: {
      ...target.nodes,
      ...(nodes as TemplateDocument['nodes']),
      [opts.parentId]: { ...parent, children },
    },
    styleLayers: { ...target.styleLayers, ...(styleLayers as TemplateDocument['styleLayers']) },
    tokens: { ...target.tokens, ...(p.tokens ?? {}) },
    variables: { ...target.variables, ...(variables as TemplateDocument['variables']) },
    bindings: { ...target.bindings, ...(bindings as TemplateDocument['bindings']) },
    assets: { ...target.assets, ...((p.assets ?? {}) as TemplateDocument['assets']) },
  }

  const check = parseTemplateDocument(doc)
  if (!check.ok) return { ok: false, reason: 'invalid' }
  return { ok: true, result: { doc: check.doc, missingVariables, pasted } }
}

export type PasteCommand =
  | { ok: true; name: string; patch: PatchOp[]; missingVariables: string[] }
  | {
      ok: false
      reason: 'invalid' | 'too-large' | 'no-root' | 'missing-variables'
      missingVariables: string[]
    }

/**
 * The paste as an undoable command. A payload whose bindings need variables the target
 * lacks comes back as `missing-variables` so the creator can choose; nothing is applied.
 */
export function pasteTransfer(
  target: TemplateDocument,
  payload: unknown,
  opts: { parentId: string; index: number; random?: () => number },
): PasteCommand {
  const probe = pasteNodes(target, payload, { ...opts, acceptMissingVariables: true })
  if (!probe.ok) return { ok: false, reason: probe.reason, missingVariables: [] }
  if (probe.result.missingVariables.length > 0)
    return {
      ok: false,
      reason: 'missing-variables',
      missingVariables: probe.result.missingVariables,
    }

  const next = probe.result.doc
  const patch: PatchOp[] = []
  for (const [id, node] of Object.entries(next.nodes))
    if (!target.nodes[id]) patch.push({ op: 'add', path: ['nodes', id], value: node })
  patch.push({
    op: 'replace',
    path: ['nodes', opts.parentId, 'children'],
    value: next.nodes[opts.parentId].children,
  })
  for (const key of ['styleLayers', 'variables', 'bindings', 'assets'] as const)
    for (const [id, value] of Object.entries(next[key]))
      if (!(target[key] as Record<string, unknown>)[id])
        patch.push({ op: 'add', path: [key, id], value })
  for (const [name, value] of Object.entries(next.tokens))
    if (target.tokens[name] === undefined) patch.push({ op: 'add', path: ['tokens', name], value })

  return {
    ok: true,
    name: `Paste ${probe.result.pasted.length} node(s)`,
    patch,
    missingVariables: [],
  }
}
