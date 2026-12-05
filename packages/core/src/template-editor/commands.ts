/**
 * Editor commands (VTB-210). Each command reads the document and returns a
 * named patch; none mutates. The builder runs a command through `execute`
 * in ./history, so every edit takes the same validated, undoable path.
 */
import {
  newNodeId,
  NODE_LOCKS,
  type Declaration,
  type NodeLock,
  type TemplateDocument,
  type TemplateNode,
} from '../template-doc/schema'
import { validateDeclaration } from '../template-doc/allowed-properties'
import { getWidget } from '../template-runtime/widgets/catalog'
import { MOTION_PRESETS, clampMotionDuration } from '../template-runtime/motion'
import { readPartInstanceProps, subtreeIds as partSubtreeIds } from '../template-doc/parts'
import type { CommandResult } from './history'
import { applyPatch, type PatchOp } from './patch'

export class CommandError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CommandError'
  }
}

function need(doc: TemplateDocument, id: string): TemplateNode {
  const n = doc.nodes[id]
  if (!n) throw new CommandError(`node ${id} does not exist`)
  return n
}

function parentOf(doc: TemplateDocument, id: string): string | undefined {
  for (const n of Object.values(doc.nodes)) if (n.children.includes(id)) return n.id
  return undefined
}

/** Ids of a node and all its descendants, parents before children. */
export function subtreeIds(doc: TemplateDocument, id: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop() as string
    if (seen.has(cur) || !doc.nodes[cur]) continue
    seen.add(cur)
    out.push(cur)
    for (const c of [...doc.nodes[cur].children].reverse()) stack.push(c)
  }
  return out
}

export interface AddNodeInput {
  parentId: string
  kind: string
  index?: number
  props?: Record<string, unknown>
  lock?: NodeLock
  label?: string
  /** Fixed id for tests and imports; random when omitted. */
  id?: string
  random?: () => number
}

export function addNode(
  doc: TemplateDocument,
  input: AddNodeInput,
): CommandResult & { id: string } {
  const parent = need(doc, input.parentId)
  const id = input.id ?? newNodeId(input.random)
  if (doc.nodes[id]) throw new CommandError(`node id ${id} is already used`)
  const index = input.index ?? parent.children.length
  if (index < 0 || index > parent.children.length) throw new CommandError('index out of range')
  const node: TemplateNode = {
    id,
    kind: input.kind,
    props: input.props ?? {},
    children: [],
    styleRefs: [],
    // Input widgets hold learner values, so they start as input nodes (VTB-510 rule 1).
    lock: input.lock ?? (getWidget(input.kind)?.group === 'input' ? 'input' : 'locked'),
    hidden: {},
    ...(input.label ? { label: input.label } : {}),
  }
  return {
    id,
    name: `Add ${input.kind}`,
    patch: [
      { op: 'add', path: ['nodes', id], value: node },
      { op: 'add', path: ['nodes', input.parentId, 'children', index], value: id },
    ],
  }
}

export interface MakePartInput {
  /** The node whose subtree becomes a part. */
  id: string
  name?: string
  partId?: string
  instanceId?: string
  random?: () => number
}

/**
 * Make the selected subtree a reusable part (VTB-150): one part record points at the existing
 * nodes, and the node's parent now lists an instance of it.
 */
export function makePartNode(doc: TemplateDocument, input: MakePartInput): CommandResult {
  const node = need(doc, input.id)
  if (node.kind === 'part') throw new CommandError('a part instance cannot become a part')
  if (doc.pages.some((p) => p.root === input.id))
    throw new CommandError('a page root cannot become a part')
  const parent = parentOf(doc, input.id)
  if (!parent) throw new CommandError(`node ${input.id} has no parent`)
  const partId = input.partId ?? newNodeId(input.random)
  const instanceId = input.instanceId ?? newNodeId(input.random)
  if (doc.parts[partId]) throw new CommandError(`part ${partId} is already used`)
  if (doc.nodes[instanceId]) throw new CommandError(`node id ${instanceId} is already used`)
  const index = doc.nodes[parent].children.indexOf(input.id)
  const name = (input.name ?? node.label ?? node.kind).slice(0, 80)
  const instance: TemplateNode = {
    id: instanceId,
    kind: 'part',
    props: { ref: partId, overrides: {}, slotFill: {} },
    children: [],
    styleRefs: [],
    lock: 'locked',
    hidden: {},
  }
  return {
    name: `Make part ${name}`,
    patch: [
      {
        op: 'add',
        path: ['parts', partId],
        value: { id: partId, name, root: input.id, slots: {}, overridable: {} },
      },
      { op: 'add', path: ['nodes', instanceId], value: instance },
      { op: 'replace', path: ['nodes', parent, 'children', index], value: instanceId },
    ],
  }
}

/** Remove a node and its subtree, with everything that belonged only to it. */
export function removeNode(doc: TemplateDocument, id: string): CommandResult {
  const node = need(doc, id)
  if (doc.pages.some((p) => p.root === id)) throw new CommandError('a page root cannot be removed')
  const parent = parentOf(doc, id)
  const ops: PatchOp[] = []
  if (parent) {
    ops.push({
      op: 'remove',
      path: ['nodes', parent, 'children', doc.nodes[parent].children.indexOf(id)],
    })
  }
  const ids = new Set(subtreeIds(doc, id))
  for (const nid of ids) ops.push({ op: 'remove', path: ['nodes', nid] })
  // Local style layers, variables and bindings owned by removed nodes go too.
  for (const [lid, layer] of Object.entries(doc.styleLayers)) {
    if (layer.type === 'local' && layer.nodeId && ids.has(layer.nodeId)) {
      ops.push({ op: 'remove', path: ['styleLayers', lid] })
    }
  }
  for (const [vid, v] of Object.entries(doc.variables)) {
    if (ids.has(v.scope)) ops.push({ op: 'remove', path: ['variables', vid] })
  }
  for (const [bid, b] of Object.entries(doc.bindings)) {
    if (ids.has(b.nodeId)) ops.push({ op: 'remove', path: ['bindings', bid] })
  }
  return { name: `Delete ${node.label ?? node.kind}`, patch: ops }
}

/** Move a node: one transaction touching the old parent, the new parent. */
export function moveNode(
  doc: TemplateDocument,
  id: string,
  newParentId: string,
  index: number,
): CommandResult {
  const node = need(doc, id)
  need(doc, newParentId)
  if (doc.pages.some((p) => p.root === id)) throw new CommandError('a page root cannot be moved')
  if (new Set(subtreeIds(doc, id)).has(newParentId))
    throw new CommandError('a node cannot move into itself')
  const oldParent = parentOf(doc, id)
  if (!oldParent) throw new CommandError(`node ${id} is not on a page`)
  const oldIndex = doc.nodes[oldParent].children.indexOf(id)
  const target = doc.nodes[newParentId].children
  const maxIndex = oldParent === newParentId ? target.length - 1 : target.length
  if (index < 0 || index > maxIndex) throw new CommandError('index out of range')
  if (oldParent === newParentId && oldIndex === index)
    return { name: `Move ${node.label ?? node.kind}`, patch: [] }
  return {
    name: `Move ${node.label ?? node.kind}`,
    patch: [
      { op: 'remove', path: ['nodes', oldParent, 'children', oldIndex] },
      { op: 'add', path: ['nodes', newParentId, 'children', index], value: id },
    ],
  }
}

export function setProp(
  doc: TemplateDocument,
  id: string,
  prop: string,
  value: unknown,
  mergeKey?: string,
): CommandResult {
  const node = need(doc, id)
  const has = Object.prototype.hasOwnProperty.call(node.props, prop)
  return {
    name: `Set ${prop}`,
    mergeKey: mergeKey ?? undefined,
    patch: [{ op: has ? 'replace' : 'add', path: ['nodes', id, 'props', prop], value }],
  }
}

/** Replace a node's action list (VTB-320); null clears it. Validation runs on execute. */
export function setActions(
  doc: TemplateDocument,
  id: string,
  actions: { event: string; action: string; args: Record<string, unknown> }[] | null,
): CommandResult {
  const node = need(doc, id)
  const has = node.actions !== undefined
  if (!actions || actions.length === 0) {
    if (!has) return { name: 'Clear actions', patch: [] }
    return { name: 'Clear actions', patch: [{ op: 'remove', path: ['nodes', id, 'actions'] }] }
  }
  if (actions.length > 6) throw new CommandError('a node takes at most 6 actions')
  return {
    name: actions.length === 1 ? 'Set action' : 'Set actions',
    patch: [{ op: has ? 'replace' : 'add', path: ['nodes', id, 'actions'], value: actions }],
  }
}

/** Connect a prop to a data source (VTB-140). The current prop value becomes the fallback. */
export function bindProp(
  doc: TemplateDocument,
  nodeId: string,
  prop: string,
  sourceId: string,
): CommandResult {
  const node = need(doc, nodeId)
  const existing = Object.entries(doc.bindings).find(
    (e) => e[1].nodeId === nodeId && e[1].prop === prop,
  )
  const id = existing ? existing[0] : newNodeId()
  const fallback =
    typeof node.props[prop] === 'string' ||
    typeof node.props[prop] === 'number' ||
    typeof node.props[prop] === 'boolean'
      ? (node.props[prop] as string | number | boolean)
      : null
  const value = { id, nodeId, prop, expr: { op: 'src', id: sourceId }, fallback }
  return {
    name: `${existing ? 'Rebind' : 'Bind'} ${prop}`,
    patch: [{ op: existing ? 'replace' : 'add', path: ['bindings', id], value }],
  }
}

/** Remove the binding on a prop, keeping the value it last showed (VTB-140). */
export function unbindProp(doc: TemplateDocument, nodeId: string, prop: string): CommandResult {
  const existing = Object.entries(doc.bindings).find(
    (e) => e[1].nodeId === nodeId && e[1].prop === prop,
  )
  if (!existing) return { name: 'Unbind', patch: [] }
  return { name: `Unbind ${prop}`, patch: [{ op: 'remove', path: ['bindings', existing[0]] }] }
}

/** Add or update document tokens in one step (VTB-120 rule 9 token import). */
export function setTokens(doc: TemplateDocument, tokens: Record<string, string>): CommandResult {
  const ops: PatchOp[] = []
  for (const [name, value] of Object.entries(tokens)) {
    const has = Object.prototype.hasOwnProperty.call(doc.tokens, name)
    ops.push({ op: has ? 'replace' : 'add', path: ['tokens', name], value })
  }
  return { name: `Import ${ops.length} token(s)`, patch: ops }
}

/**
 * Detach a part instance (VTB-150 rule 6): the part's subtree is copied into the page with fresh
 * ids, declared overrides are applied to the copies, slot fills take their placeholder's place,
 * and the instance node is replaced by the copied root.
 */
export function detachPartNode(
  doc: TemplateDocument,
  instanceId: string,
  random?: () => number,
): CommandResult {
  const instance = need(doc, instanceId)
  if (instance.kind !== 'part') throw new CommandError('that node is not a part instance')
  const props = readPartInstanceProps(instance)
  const part = props ? doc.parts[props.ref] : undefined
  if (!props || !part) throw new CommandError('the part is missing')
  const parent = parentOf(doc, instanceId)
  if (!parent) throw new CommandError('the instance has no parent')
  const ids = partSubtreeIds(doc.nodes, part.root)
  // The copied root keeps the instance's own id, so the selection and its place survive.
  const remap = new Map<string, string>()
  remap.set(part.root, instanceId)
  for (const old of ids) if (old !== part.root) remap.set(old, newNodeId(random))
  const ops: PatchOp[] = []
  const copies = new Map<string, TemplateNode>()
  for (const old of ids) {
    const node = doc.nodes[old]
    const overrides = props.overrides[old]
    copies.set(remap.get(old) as string, {
      ...node,
      id: remap.get(old) as string,
      props: overrides ? { ...node.props, ...overrides } : node.props,
      children: node.children.map((c) => remap.get(c) ?? c),
    })
  }
  // Slot fills replace the placeholder copies inside the copy.
  for (const [slot, placeholder] of Object.entries(part.slots)) {
    const fill = props.slotFill[slot]
    if (!fill || fill.length === 0) continue
    const copiedPlaceholder = remap.get(placeholder)
    if (!copiedPlaceholder) continue
    for (const copy of copies.values()) {
      const at = copy.children.indexOf(copiedPlaceholder)
      if (at === -1) continue
      const children = [...copy.children]
      children.splice(at, 1, ...fill)
      copies.set(copy.id, { ...copy, children })
    }
    copies.delete(copiedPlaceholder)
  }
  for (const copy of copies.values())
    ops.push({
      op: copy.id === instanceId ? 'replace' : 'add',
      path: ['nodes', copy.id],
      value: copy,
    })
  void parent
  return { name: `Detach ${part.name}`, patch: ops }
}

/**
 * Multi-select edits (VTB-240 rule 2): one command, one undo step, whatever the selection size.
 * Each command composes the single-node command and merges their patches.
 */
export function setHiddenMany(
  doc: TemplateDocument,
  ids: readonly string[],
  breakpointId: string,
  hidden: boolean,
): CommandResult {
  const ops: PatchOp[] = []
  for (const id of ids) ops.push(...setHidden(doc, id, breakpointId, hidden).patch)
  return {
    name: hidden ? `Hide ${ids.length}` : `Show ${ids.length}`,
    mergeKey: `hidden-many:${ids.join(',')}`,
    patch: ops,
  }
}

export function setLockMany(
  doc: TemplateDocument,
  ids: readonly string[],
  lock: NodeLock,
): CommandResult {
  const ops: PatchOp[] = []
  for (const id of ids) ops.push(...setLock(doc, id, lock).patch)
  return { name: `Mark ${ids.length} ${lock}`, mergeKey: `lock-many:${ids.join(',')}`, patch: ops }
}

export function removeMany(doc: TemplateDocument, ids: readonly string[]): CommandResult {
  const removable = ids.filter((id) => !doc.pages.some((p) => p.root === id))
  if (removable.length === 0) throw new CommandError('a page root cannot be removed')
  const ops: PatchOp[] = []
  // Build each removal against the document as it will be, so child indices stay correct.
  let working = doc
  for (const id of removable) {
    if (!working.nodes[id]) continue
    // removeNode drops the subtree, its local layers, variables and bindings.
    const step = removeNode(working, id).patch
    ops.push(...step)
    working = applyPatch(working, step).doc
  }
  return { name: `Delete ${removable.length}`, patch: ops }
}

/** Set or clear a node's motion preset (VTB-330); the duration is clamped here. */
export function setMotion(
  doc: TemplateDocument,
  id: string,
  motion: { preset: string; duration?: number } | null,
): CommandResult {
  const node = need(doc, id)
  const has = node.motion !== undefined
  if (!motion) {
    if (!has) return { name: 'Clear motion', patch: [] }
    return { name: 'Clear motion', patch: [{ op: 'remove', path: ['nodes', id, 'motion'] }] }
  }
  if (!(MOTION_PRESETS as readonly string[]).includes(motion.preset))
    throw new CommandError(`unknown motion preset ${motion.preset}`)
  const value = { preset: motion.preset, duration: clampMotionDuration(motion.duration) }
  return {
    name: `Motion ${motion.preset}`,
    mergeKey: `motion:${id}`,
    patch: [{ op: has ? 'replace' : 'add', path: ['nodes', id, 'motion'], value }],
  }
}

export function removeProp(doc: TemplateDocument, id: string, prop: string): CommandResult {
  const node = need(doc, id)
  if (!Object.prototype.hasOwnProperty.call(node.props, prop))
    throw new CommandError(`prop ${prop} is not set`)
  return { name: `Reset ${prop}`, patch: [{ op: 'remove', path: ['nodes', id, 'props', prop] }] }
}

export function setLock(doc: TemplateDocument, id: string, lock: NodeLock): CommandResult {
  need(doc, id)
  if (!NODE_LOCKS.includes(lock)) throw new CommandError(`unknown lock ${lock}`)
  return {
    name: `Mark ${lock}`,
    patch: [{ op: 'replace', path: ['nodes', id, 'lock'], value: lock }],
  }
}

export function setLabel(doc: TemplateDocument, id: string, label: string): CommandResult {
  const node = need(doc, id)
  const clean = label.trim()
  const path = ['nodes', id, 'label']
  return {
    name: 'Rename',
    mergeKey: `label:${id}`,
    patch: clean
      ? [{ op: node.label === undefined ? 'add' : 'replace', path, value: clean }]
      : node.label === undefined
        ? []
        : [{ op: 'remove', path }],
  }
}

export function setHidden(
  doc: TemplateDocument,
  id: string,
  breakpointId: string,
  hidden: boolean,
): CommandResult {
  need(doc, id)
  if (!doc.breakpoints.some((b) => b.id === breakpointId))
    throw new CommandError(`unknown breakpoint ${breakpointId}`)
  const has = breakpointId in doc.nodes[id].hidden
  const path = ['nodes', id, 'hidden', breakpointId]
  if (!hidden) {
    return { name: 'Show', patch: has ? [{ op: 'remove', path }] : [] }
  }
  return { name: 'Hide', patch: [{ op: has ? 'replace' : 'add', path, value: true }] }
}

/** Add or replace one declaration on a node's local layer, creating the layer when needed. */
export function setDeclaration(
  doc: TemplateDocument,
  id: string,
  decl: Declaration,
): CommandResult {
  const node = need(doc, id)
  const problem = validateDeclaration(decl)
  if (problem) throw new CommandError(problem)
  if (decl.breakpoint && !doc.breakpoints.some((b) => b.id === decl.breakpoint)) {
    throw new CommandError(`unknown breakpoint ${decl.breakpoint}`)
  }
  const existing = node.styleRefs.map((r) => doc.styleLayers[r]).find((l) => l?.type === 'local')
  if (!existing) {
    const lid = `local-${id.slice(0, 12)}`
    if (doc.styleLayers[lid]) throw new CommandError(`style layer ${lid} already exists`)
    return {
      name: `Style ${decl.property}`,
      patch: [
        {
          op: 'add',
          path: ['styleLayers', lid],
          value: { id: lid, type: 'local', nodeId: id, declarations: [decl] },
        },
        { op: 'add', path: ['nodes', id, 'styleRefs', node.styleRefs.length], value: lid },
      ],
    }
  }
  const i = existing.declarations.findIndex(
    (d) =>
      d.property === decl.property &&
      d.breakpoint === decl.breakpoint &&
      (d.state ?? 'default') === (decl.state ?? 'default'),
  )
  const base = ['styleLayers', existing.id, 'declarations']
  return {
    name: `Style ${decl.property}`,
    mergeKey: `style:${id}:${decl.property}:${decl.breakpoint ?? ''}:${decl.state ?? 'default'}`,
    patch:
      i >= 0
        ? [{ op: 'replace', path: [...base, i], value: decl }]
        : [{ op: 'add', path: [...base, existing.declarations.length], value: decl }],
  }
}

/** Reorder a node's style layers; the list shown is exactly the merge order. */
export function reorderStyleRefs(
  doc: TemplateDocument,
  id: string,
  from: number,
  to: number,
): CommandResult {
  const node = need(doc, id)
  const n = node.styleRefs.length
  if (from < 0 || from >= n || to < 0 || to >= n) throw new CommandError('index out of range')
  if (from === to) return { name: 'Reorder styles', patch: [] }
  const ref = node.styleRefs[from]
  return {
    name: 'Reorder styles',
    patch: [
      { op: 'remove', path: ['nodes', id, 'styleRefs', from] },
      { op: 'add', path: ['nodes', id, 'styleRefs', to], value: ref },
    ],
  }
}

export function setTemplateTitle(doc: TemplateDocument, title: string): CommandResult {
  const clean = title.trim()
  if (!clean) throw new CommandError('title cannot be empty')
  return {
    name: 'Rename template',
    mergeKey: 'title',
    patch: [{ op: 'replace', path: ['title'], value: clean }],
  }
}
