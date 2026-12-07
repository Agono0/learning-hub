/**
 * Slots and reusable parts (VTB-150). A part is a subtree stored once in the document's flat
 * node map; a part instance is a node of kind `part` whose props point at it
 * (`{ref, overrides, slotFill}`). Editing the part changes every instance because instances
 * share the one stored subtree. A part declares named slots (placeholder nodes inside its
 * subtree) and the props an instance may override; an instance fills slots with page-side child
 * nodes and stores only declared overrides.
 */
import type { TemplateDocument, TemplateNode, TemplatePart } from './schema'

export const PART_KIND = 'part'

const NODE_ID_RE = /^[A-Za-z0-9_-]{21}$/
const PART_REF_RE = /^[A-Za-z0-9_-]{1,40}$/

/** Props of a node of kind `part`. Was `partInstancePropsSchema`. */
export interface PartInstanceProps {
  ref: string
  overrides: Record<string, Record<string, unknown>>
  /** Slot name to the page-side child node ids that fill it. */
  slotFill: Record<string, string[]>
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const PART_PROPS_KEYS = ['ref', 'overrides', 'slotFill'] as const

const describe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

/** One validation problem, shaped like a zod issue so callers can keep rendering paths. */
export interface PartPropsValidationIssue {
  path: (string | number)[]
  message: string
}

/**
 * Validate instance props. The schema was `.strict()`, so an unknown key rejects the
 * whole object rather than being dropped - that is preserved here.
 */
export function validatePartInstanceProps(
  raw: unknown,
): { data: PartInstanceProps } | { issues: PartPropsValidationIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: `Expected object, received ${describe(raw)}` }] }
  }
  const issues: PartPropsValidationIssue[] = []
  const unknownKeys = Object.keys(raw).filter(
    (key) => !(PART_PROPS_KEYS as readonly string[]).includes(key),
  )
  if (unknownKeys.length > 0) {
    issues.push({
      path: [],
      message: `Unrecognized key(s) in object: ${unknownKeys.map((k) => `'${k}'`).join(', ')}`,
    })
  }
  const ref = raw.ref
  if (typeof ref !== 'string') {
    issues.push({ path: ['ref'], message: `Expected string, received ${describe(ref)}` })
  } else if (!PART_REF_RE.test(ref)) {
    issues.push({ path: ['ref'], message: 'Invalid' })
  }
  const overrides: Record<string, Record<string, unknown>> = {}
  if (raw.overrides !== undefined) {
    if (!isPlainObject(raw.overrides)) {
      issues.push({
        path: ['overrides'],
        message: `Expected object, received ${describe(raw.overrides)}`,
      })
    } else {
      for (const [target, patch] of Object.entries(raw.overrides)) {
        if (!isPlainObject(patch)) {
          issues.push({
            path: ['overrides', target],
            message: `Expected object, received ${describe(patch)}`,
          })
          continue
        }
        overrides[target] = { ...patch }
      }
    }
  }
  const slotFill: Record<string, string[]> = {}
  if (raw.slotFill !== undefined) {
    if (!isPlainObject(raw.slotFill)) {
      issues.push({
        path: ['slotFill'],
        message: `Expected object, received ${describe(raw.slotFill)}`,
      })
    } else {
      for (const [slot, ids] of Object.entries(raw.slotFill)) {
        if (!Array.isArray(ids)) {
          issues.push({
            path: ['slotFill', slot],
            message: `Expected array, received ${describe(ids)}`,
          })
          continue
        }
        const clean: string[] = []
        ids.forEach((id, index) => {
          if (typeof id !== 'string' || !NODE_ID_RE.test(id)) {
            issues.push({ path: ['slotFill', slot, index], message: 'Invalid' })
            return
          }
          clean.push(id)
        })
        slotFill[slot] = clean
      }
    }
  }
  if (issues.length > 0) return { issues }
  return { data: { ref: ref as string, overrides, slotFill } }
}

export function parsePartInstancePropsValue(raw: unknown): PartInstanceProps | null {
  const result = validatePartInstanceProps(raw)
  return 'data' in result ? result.data : null
}

/** Compatibility shim for `readPartInstanceProps` and the tests that drove the schema. */
export const partInstancePropsSchema = {
  parse(raw: unknown): PartInstanceProps {
    const value = parsePartInstancePropsValue(raw)
    if (!value) throw new Error('invalid part instance props')
    return value
  },
  safeParse(raw: unknown) {
    const value = parsePartInstancePropsValue(raw)
    return value
      ? { success: true as const, data: value }
      : {
          success: false as const,
          error: { issues: [{ path: [] as string[], message: 'invalid part instance props' }] },
        }
  },
}

export const isPartInstance = (node: TemplateNode): boolean => node.kind === PART_KIND

/** The instance's props, or null when they do not parse. */
export function readPartInstanceProps(node: TemplateNode): PartInstanceProps | null {
  const r = partInstancePropsSchema.safeParse(node.props)
  return r.success ? r.data : null
}

/** Node ids in a subtree, walk order; stops at the nodes map's edges. */
export function subtreeIds(nodes: Record<string, TemplateNode>, rootId: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const stack = [rootId]
  while (stack.length > 0) {
    const id = stack.pop() as string
    if (seen.has(id)) continue
    const node = nodes[id]
    if (!node) continue
    seen.add(id)
    out.push(id)
    for (const c of node.children) stack.push(c)
  }
  return out
}

/** Part ids a part directly instantiates inside its own subtree. */
function partRefs(doc: TemplateDocument, part: TemplatePart): Set<string> {
  const refs = new Set<string>()
  for (const id of subtreeIds(doc.nodes, part.root)) {
    const node = doc.nodes[id]
    if (node && isPartInstance(node)) {
      const props = readPartInstanceProps(node)
      if (props) refs.add(props.ref)
    }
  }
  return refs
}

/**
 * A part cannot contain an instance of itself, directly or through other parts (rule 5).
 * Returns the cycle as part ids, or null.
 */
export function findPartCycle(doc: TemplateDocument): string[] | null {
  const graph = new Map<string, Set<string>>()
  for (const part of Object.values(doc.parts)) graph.set(part.id, partRefs(doc, part))
  const state = new Map<string, 1 | 2>()
  const stack: string[] = []
  const visit = (id: string): string[] | null => {
    state.set(id, 1)
    stack.push(id)
    for (const next of graph.get(id) ?? []) {
      if (!graph.has(next)) continue
      if (state.get(next) === 1) return [...stack.slice(stack.indexOf(next)), next]
      if (!state.get(next)) {
        const found = visit(next)
        if (found) return found
      }
    }
    stack.pop()
    state.set(id, 2)
    return null
  }
  for (const id of graph.keys()) {
    if (!state.get(id)) {
      const found = visit(id)
      if (found) return found
    }
  }
  return null
}

export interface PartIssue {
  code:
    | 'part-ref-missing'
    | 'part-cycle'
    | 'part-root-missing'
    | 'part-slot-unknown'
    | 'part-override-undeclared'
    | 'part-props-invalid'
  message: string
  path: string
  nodeId?: string
}

/** Cross-field part rules the envelope schema cannot check. Never mutates. */
export function validateParts(doc: TemplateDocument): PartIssue[] {
  const issues: PartIssue[] = []
  for (const part of Object.values(doc.parts)) {
    if (!doc.nodes[part.root])
      issues.push({
        code: 'part-root-missing',
        path: `parts.${part.id}.root`,
        message: `part ${part.name} root ${part.root} does not exist`,
      })
    for (const nodeIdInPart of subtreeIds(doc.nodes, part.root)) {
      const node = doc.nodes[nodeIdInPart]
      if (node && isPartInstance(node)) {
        const props = readPartInstanceProps(node)
        if (props && !doc.parts[props.ref])
          issues.push({
            code: 'part-ref-missing',
            path: `nodes.${nodeIdInPart}.props.ref`,
            nodeId: nodeIdInPart,
            message: `part ${part.name} uses missing part ${props.ref}`,
          })
      }
    }
  }
  const cycle = findPartCycle(doc)
  if (cycle)
    issues.push({
      code: 'part-cycle',
      path: 'parts',
      message: `parts form a cycle: ${cycle.map((p) => doc.parts[p]?.name ?? p).join(' -> ')}`,
    })
  for (const [id, node] of Object.entries(doc.nodes)) {
    if (!isPartInstance(node)) continue
    const props = readPartInstanceProps(node)
    if (!props) {
      issues.push({
        code: 'part-props-invalid',
        path: `nodes.${id}.props`,
        nodeId: id,
        message: 'part instance props must be {ref, overrides, slotFill}',
      })
      continue
    }
    const part = doc.parts[props.ref]
    if (!part) {
      issues.push({
        code: 'part-ref-missing',
        path: `nodes.${id}.props.ref`,
        nodeId: id,
        message: `instance points at missing part ${props.ref}`,
      })
      continue
    }
    for (const slot of Object.keys(props.slotFill)) {
      if (!part.slots[slot])
        issues.push({
          code: 'part-slot-unknown',
          path: `nodes.${id}.props.slotFill.${slot}`,
          nodeId: id,
          message: `part ${part.name} has no slot ${slot}`,
        })
    }
    for (const [target, keys] of Object.entries(props.overrides)) {
      const declared = part.overridable[target] ?? []
      for (const key of keys ? Object.keys(keys) : []) {
        if (!declared.includes(key))
          issues.push({
            code: 'part-override-undeclared',
            path: `nodes.${id}.props.overrides.${target}.${key}`,
            nodeId: id,
            message: `part ${part.name} does not allow overriding ${key} on ${target}`,
          })
      }
    }
  }
  return issues
}

/** Expanded size of one part: its subtree plus the expansions of instances inside it. */
export function expandedPartSize(doc: TemplateDocument, partId: string): number {
  const sizeOf = new Map<string, number>()
  const measuring = new Set<string>()
  const measure = (id: string): number => {
    const cached = sizeOf.get(id)
    if (cached !== undefined) return cached
    if (measuring.has(id)) return 0
    measuring.add(id)
    const part = doc.parts[id]
    let size = 0
    if (part) {
      for (const id of subtreeIds(doc.nodes, part.root)) {
        size += 1
        const node = doc.nodes[id]
        if (node && isPartInstance(node)) {
          const props = readPartInstanceProps(node)
          if (props && doc.parts[props.ref]) size += measure(props.ref)
        }
      }
    }
    measuring.delete(id)
    sizeOf.set(id, size)
    return size
  }
  return measure(partId)
}

/**
 * Expanded node count (rule 7): each instance counts the part's whole subtree, so reuse cannot
 * bypass the size limits. Returns null when a part cycle makes the count meaningless.
 */
export function expandedNodeCount(doc: TemplateDocument): number | null {
  if (findPartCycle(doc)) return null
  const measure = (partId: string) => expandedPartSize(doc, partId)
  let total = 0
  const counted = new Set<string>()
  const walk = (rootId: string) => {
    const stack = [rootId]
    while (stack.length > 0) {
      const id = stack.pop() as string
      if (counted.has(id)) continue
      const node = doc.nodes[id]
      if (!node) continue
      counted.add(id)
      total += 1
      if (isPartInstance(node)) {
        const props = readPartInstanceProps(node)
        if (props && doc.parts[props.ref]) total += measure(props.ref)
        for (const fills of Object.values(props?.slotFill ?? {})) stack.push(...fills)
      }
      for (const c of node.children) stack.push(c)
    }
  }
  for (const page of doc.pages) walk(page.root)
  return total
}

export type MakePartResult = { ok: true; doc: TemplateDocument } | { ok: false; message: string }

/**
 * Make the subtree at `rootId` a part: the part record points at the same nodes (nothing is
 * copied, so existing instances of the new part would share them), and every parent that listed
 * `rootId` now lists a fresh instance node instead.
 */
export function makePart(
  doc: TemplateDocument,
  input: { rootId: string; partId: string; name: string; instanceId: string },
): MakePartResult {
  const root = doc.nodes[input.rootId]
  if (!root) return { ok: false, message: `node ${input.rootId} does not exist` }
  if (doc.parts[input.partId]) return { ok: false, message: `part ${input.partId} exists` }
  if (doc.nodes[input.instanceId]) return { ok: false, message: `node ${input.instanceId} exists` }
  if (isPartInstance(root)) return { ok: false, message: 'a part instance cannot become a part' }
  const instance: TemplateNode = {
    id: input.instanceId,
    kind: PART_KIND,
    props: { ref: input.partId, overrides: {}, slotFill: {} },
    children: [],
    styleRefs: [],
    lock: 'locked',
    hidden: {},
  }
  const nodes: Record<string, TemplateNode> = { ...doc.nodes, [input.instanceId]: instance }
  let replaced = 0
  for (const [id, node] of Object.entries(nodes)) {
    const at = node.children.indexOf(input.rootId)
    if (at === -1 || id === input.rootId) continue
    const children = [...node.children]
    children[at] = input.instanceId
    nodes[id] = { ...node, children }
    replaced += 1
  }
  // A page root turned into a part keeps the page pointing at the subtree; no instance there.
  const part: TemplatePart = {
    id: input.partId,
    name: input.name,
    root: input.rootId,
    slots: {},
    overridable: {},
  }
  if (replaced === 0 && !doc.pages.some((p) => p.root === input.rootId))
    return { ok: false, message: `node ${input.rootId} is not on any page` }
  return { ok: true, doc: { ...doc, nodes, parts: { ...doc.parts, [input.partId]: part } } }
}

/**
 * Detach an instance (rule 6): the part subtree is copied into the page with fresh ids and the
 * instance node becomes the copied root; the part itself is untouched.
 */
export function detachPart(
  doc: TemplateDocument,
  instanceId: string,
  freshId: () => string,
): MakePartResult {
  const instance = doc.nodes[instanceId]
  if (!instance || !isPartInstance(instance))
    return { ok: false, message: `${instanceId} is not a part instance` }
  const props = readPartInstanceProps(instance)
  const part = props ? doc.parts[props.ref] : undefined
  if (!props || !part) return { ok: false, message: 'the part is missing' }
  const ids = subtreeIds(doc.nodes, part.root)
  const remap = new Map<string, string>()
  for (const old of ids) remap.set(old, freshId())
  const nodes: Record<string, TemplateNode> = { ...doc.nodes }
  for (const old of ids) {
    const node = doc.nodes[old]
    const overrides = props.overrides[old]
    nodes[remap.get(old) as string] = {
      ...node,
      id: remap.get(old) as string,
      props: overrides ? { ...node.props, ...overrides } : node.props,
      children: node.children.map((c) => remap.get(c) ?? c),
    }
  }
  // The instance node turns into the copied subtree's root, keeping its place in its parent.
  const copiedRoot = remap.get(part.root) as string
  nodes[instanceId] = {
    ...nodes[copiedRoot],
    id: instanceId,
    label: instance.label,
    lock: instance.lock,
  }
  if (instanceId !== copiedRoot) delete nodes[copiedRoot]
  // Slot fills take the placeholder's place inside the copy; the placeholder copy is dropped.
  for (const [slot, placeholder] of Object.entries(part.slots)) {
    const fill = props.slotFill[slot]
    if (!fill || fill.length === 0) continue
    const copiedPlaceholder = remap.get(placeholder) as string
    for (const old of ids) {
      const node = nodes[remap.get(old) as string]
      if (!node) continue
      const at = node.children.indexOf(copiedPlaceholder)
      if (at === -1) continue
      const children = [...node.children]
      children.splice(at, 1, ...fill)
      nodes[node.id] = { ...node, children }
    }
    delete nodes[copiedPlaceholder]
  }
  return { ok: true, doc: { ...doc, nodes } }
}
