/**
 * Style source bar and effective style (VTB-241 rules 1, 3 and 6).
 *
 * A node's style is a merge over layers (VTB-120). The style tab lists those
 * layers in merge order, shows which one receives an edit, can turn the node's
 * own layer into a named token layer, and explains which layer won each
 * property. The explanation comes from the same ranking the renderer uses, so
 * the two can never disagree.
 */
import {
  winningDeclarations,
  type StyleContext,
  type StyleLayer,
  type StyleValue,
  type TemplateDocument,
  type WinningDeclaration,
} from '../template-doc'
import { CommandError } from './commands'
import type { CommandResult } from './history'

export interface StyleSource {
  id: string
  type: StyleLayer['type']
  /** Token display name, for a token layer. */
  name?: string
  /** True for the node's own local layer: the one an edit is written to. */
  isEditTarget: boolean
  declarationCount: number
}

/**
 * The layers a node's style merges, in merge order: the kind defaults first,
 * then the node's own refs. Order matches `winningDeclarations` (rule 1).
 */
export function styleSources(doc: TemplateDocument, nodeId: string): StyleSource[] {
  const node = doc.nodes[nodeId]
  if (!node) return []
  const defaults = Object.values(doc.styleLayers)
    .filter((l) => l.type === 'kindDefault' && l.kind === node.kind)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const refs = node.styleRefs.map((r) => doc.styleLayers[r]).filter((l): l is StyleLayer => !!l)
  return [...defaults, ...refs].map((layer) => ({
    id: layer.id,
    type: layer.type,
    ...(layer.name ? { name: layer.name } : {}),
    isEditTarget: layer.type === 'local' && layer.nodeId === nodeId,
    declarationCount: layer.declarations.length,
  }))
}

/** One row of the effective style view: what shows, and which layer won it. */
export interface EffectiveStyleRow extends WinningDeclaration {
  property: string
}

/**
 * Every property that resolves on the node at this width, with the layer that
 * won it (rule 6). Sorted by property so the list is stable between renders.
 */
export function explainNodeStyle(
  doc: TemplateDocument,
  nodeId: string,
  ctx: StyleContext,
): EffectiveStyleRow[] {
  const rows: EffectiveStyleRow[] = []
  for (const [property, win] of winningDeclarations(doc, nodeId, ctx))
    rows.push({ property, ...win })
  return rows
}

/** The node's own local layer, if it has one. */
function localLayer(doc: TemplateDocument, nodeId: string): StyleLayer | undefined {
  const node = doc.nodes[nodeId]
  if (!node) return undefined
  return node.styleRefs.map((r) => doc.styleLayers[r]).find((l) => l?.type === 'local')
}

function cleanTokenName(raw: string): string {
  const name = raw.normalize('NFC').trim()
  if (!name) throw new CommandError('token name is empty')
  if (name.length > 40) throw new CommandError('token name is longer than 40 characters')
  return name
}

/**
 * Turn the node's local layer into a named token layer (rule 3). The
 * declarations move as they are and the node keeps pointing at them, so the
 * rendered result is identical before and after.
 */
export function tokenizeLocalLayer(
  doc: TemplateDocument,
  nodeId: string,
  rawName: string,
): CommandResult {
  const node = doc.nodes[nodeId]
  if (!node) throw new CommandError(`node ${nodeId} not found`)
  const local = localLayer(doc, nodeId)
  if (!local) throw new CommandError('this node has no local style to turn into a token')
  if (local.declarations.length === 0)
    throw new CommandError('this node has no local style to turn into a token')
  const name = cleanTokenName(rawName)
  const taken = Object.values(doc.styleLayers).some(
    (l) => l.type === 'token' && l.name?.normalize('NFC') === name,
  )
  if (taken) throw new CommandError(`token name "${name}" is already used`)

  let id = `token-${local.id.replace(/^local-/, '')}`
  let n = 2
  while (doc.styleLayers[id] || id === local.id)
    id = `token-${local.id.replace(/^local-/, '')}-${n++}`

  const refAt = node.styleRefs.indexOf(local.id)
  return {
    name: `Token from ${name}`,
    patch: [
      {
        op: 'add',
        path: ['styleLayers', id],
        value: {
          id,
          type: 'token',
          name,
          declarations: local.declarations.map((d) => ({ ...d })),
        },
      },
      { op: 'add', path: ['tokens', name], value: id },
      { op: 'replace', path: ['nodes', nodeId, 'styleRefs', refAt], value: id },
      { op: 'remove', path: ['styleLayers', local.id] },
    ],
  }
}

/** A token a field can point at instead of a literal value. */
export interface StyleToken {
  name: string
  layerId: string
}

/**
 * Tokens that declare this property, so a field only offers tokens that can
 * stand in for it (VTB-241 rule 4). Sorted by name for a stable list.
 */
export function tokensForField(doc: TemplateDocument, property: string): StyleToken[] {
  return Object.values(doc.styleLayers)
    .filter(
      (l): l is StyleLayer & { name: string } =>
        l.type === 'token' &&
        typeof l.name === 'string' &&
        l.declarations.some((d) => d.property === property),
    )
    .map((l) => ({ name: l.name, layerId: l.id }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

/** Values a token layer holds, so the style tab can show what a token stands for. */
export function tokenDeclarations(doc: TemplateDocument, layerId: string): StyleValue[] {
  const layer = doc.styleLayers[layerId]
  if (!layer || layer.type !== 'token') return []
  return layer.declarations.map((d) => d.value).flat()
}
