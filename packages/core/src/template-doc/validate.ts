/**
 * Graph and limit validation for a template document (VTB-100, VTB-110).
 *
 * `parseTemplateDocument` checks shape. This checks what shape cannot: dangling
 * children, cycles, second parents, missing page roots, limits, references to
 * style layers and breakpoints, and widget kinds against a registry. It never
 * throws and never mutates; it returns every problem with a path and, where
 * there is one, the node id.
 */
import {
  expandedNodeCount,
  expandedPartSize,
  isPartInstance,
  readPartInstanceProps,
  subtreeIds,
  validateParts,
} from './parts'
import { validateActions } from '../template-runtime/actions'
import {
  NODE_ID_PATTERN,
  TEMPLATE_LIMITS,
  TEMPLATE_SCHEMA_VERSION,
  serializeTemplateDocument,
  type TemplateDocument,
  type TemplateLimitName,
} from './schema'

export type ValidationCode =
  | 'schema-newer'
  | 'limit'
  | 'node-key-mismatch'
  | 'dangling-child'
  | 'cycle'
  | 'second-parent'
  | 'page-root-missing'
  | 'page-root-has-parent'
  | 'shared-page-root'
  | 'unreachable-node'
  | 'leaf-with-children'
  | 'unknown-kind'
  | 'bad-props'
  | 'unknown-style-ref'
  | 'unknown-breakpoint'
  | 'duplicate-token-name'
  | 'token-target-missing'
  | 'unknown-variable-scope'
  | 'unknown-binding-node'
  | 'part-ref-missing'
  | 'part-cycle'
  | 'part-root-missing'
  | 'part-slot-unknown'
  | 'part-override-undeclared'
  | 'part-props-invalid'
  | 'action-unknown'
  | 'action-arg-invalid'
  | 'action-target-missing'

export interface ValidationIssue {
  code: ValidationCode
  message: string
  /** Dot path inside the document, for the builder to focus. */
  path: string
  nodeId?: string
  /** Set when code is `limit`. */
  limit?: TemplateLimitName
}

export interface ValidationResult {
  ok: boolean
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
}

/** The slice of the widget registry (VTB-300) that validation needs. */
export interface KindInfo {
  acceptsChildren: boolean
  /** Return an error string for bad props, or null when they are fine. */
  checkProps?: (props: Record<string, unknown>) => string | null
}
export type KindLookup = (kind: string) => KindInfo | undefined

export interface ValidateOptions {
  kinds?: KindLookup
  /** Declared dependencies a startReview/openBlueprint action may name (VTB-320 rule 2). */
  dependencies?: {
    decks?: readonly string[]
    tags?: readonly string[]
    blueprints?: readonly string[]
  }
  /** publish: an unknown kind is an error. draft: a warning (VTB-110 rule 2). */
  mode?: 'draft' | 'publish'
  /** Highest schema this build understands. */
  knownSchema?: number
}

export function validateTemplateDocument(
  doc: TemplateDocument,
  opts: ValidateOptions = {},
): ValidationResult {
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []
  const err = (i: ValidationIssue) => errors.push(i)
  const mode = opts.mode ?? 'draft'

  if (doc.schema > (opts.knownSchema ?? TEMPLATE_SCHEMA_VERSION)) {
    err({
      code: 'schema-newer',
      path: 'schema',
      message: `document schema ${doc.schema} is newer than this app understands`,
    })
    return { ok: false, errors, warnings }
  }

  const limit = (name: TemplateLimitName, path: string, message: string) =>
    err({ code: 'limit', limit: name, path, message: `${name}: ${message}` })

  const ids = Object.keys(doc.nodes)
  if (doc.pages.length > TEMPLATE_LIMITS.maxPages) limit('maxPages', 'pages', 'too many pages')
  // Rule VTB-150.7: reuse cannot bypass the size limits, so instances count expanded.
  const expanded = expandedNodeCount(doc)
  const nodeTotal = expanded ?? ids.length
  if (nodeTotal > TEMPLATE_LIMITS.maxNodesPerDocument) {
    limit('maxNodesPerDocument', 'nodes', `${nodeTotal} nodes`)
  }
  const bytes = new TextEncoder().encode(serializeTemplateDocument(doc)).length
  if (bytes > TEMPLATE_LIMITS.maxJsonBytes) limit('maxJsonBytes', '', `${bytes} bytes`)

  for (const id of ids) {
    const n = doc.nodes[id]
    if (n.id !== id || !NODE_ID_PATTERN.test(id)) {
      err({
        code: 'node-key-mismatch',
        path: `nodes.${id}`,
        nodeId: id,
        message: `node key ${id} does not match its id`,
      })
    }
  }

  // Slot fills are page-side nodes rendered inside the instance's slots: they count as the
  // instance's children for parenting, reachability and cycle checks (VTB-150 rule 3).
  const childrenOf = (n: (typeof doc.nodes)[string]): string[] => {
    if (!isPartInstance(n)) return n.children
    const props = readPartInstanceProps(n)
    if (!props) return n.children
    return [...n.children, ...Object.values(props.slotFill).flat()]
  }

  // Parent map and dangling children.
  const parent = new Map<string, string>()
  for (const id of ids) {
    const n = doc.nodes[id]
    for (const c of childrenOf(n)) {
      if (!doc.nodes[c]) {
        err({
          code: 'dangling-child',
          path: `nodes.${id}.children`,
          nodeId: id,
          message: `node ${id} lists missing child ${c}`,
        })
        continue
      }
      if (parent.has(c) && parent.get(c) !== id) {
        err({
          code: 'second-parent',
          path: `nodes.${c}`,
          nodeId: c,
          message: `node ${c} has more than one parent (${parent.get(c)} and ${id})`,
        })
      } else if (parent.get(c) === id) {
        err({
          code: 'second-parent',
          path: `nodes.${id}.children`,
          nodeId: c,
          message: `node ${c} is listed twice under ${id}`,
        })
      }
      parent.set(c, id)
    }
  }

  // Page roots: present, parentless, not shared; per-page size and depth.
  const rootOwner = new Map<string, string>()
  const reachable = new Set<string>()
  for (const page of doc.pages) {
    if (!doc.nodes[page.root]) {
      err({
        code: 'page-root-missing',
        path: `pages.${page.id}.root`,
        nodeId: page.root,
        message: `page ${page.id} root ${page.root} does not exist`,
      })
      continue
    }
    if (parent.has(page.root)) {
      err({
        code: 'page-root-has-parent',
        path: `pages.${page.id}.root`,
        nodeId: page.root,
        message: `page ${page.id} root ${page.root} is also a child of ${parent.get(page.root)}`,
      })
    }
    if (rootOwner.has(page.root)) {
      err({
        code: 'shared-page-root',
        path: `pages.${page.id}.root`,
        nodeId: page.root,
        message: `pages ${rootOwner.get(page.root)} and ${page.id} share root ${page.root}`,
      })
      continue
    }
    rootOwner.set(page.root, page.id)

    // Iterative walk: depth, cycle, count. Colour 1 = on stack, 2 = done.
    const colour = new Map<string, 1 | 2>()
    let count = 0
    let depthReported = false
    const stack: { id: string; i: number; depth: number }[] = [{ id: page.root, i: 0, depth: 1 }]
    colour.set(page.root, 1)
    reachable.add(page.root)
    count++
    while (stack.length) {
      const top = stack[stack.length - 1]
      const node = doc.nodes[top.id]
      const walkChildren = childrenOf(node)
      if (top.i >= walkChildren.length) {
        colour.set(top.id, 2)
        stack.pop()
        continue
      }
      const c = walkChildren[top.i++]
      if (!doc.nodes[c]) continue
      const col = colour.get(c)
      if (col === 1) {
        err({
          code: 'cycle',
          path: `nodes.${top.id}.children`,
          nodeId: c,
          message: `cycle: ${c} is its own ancestor (under ${top.id})`,
        })
        continue
      }
      if (col === 2) continue
      colour.set(c, 1)
      reachable.add(c)
      count++
      // A part instance counts its whole expanded subtree on the page (VTB-150 rule 7).
      const child = doc.nodes[c]
      if (child && isPartInstance(child)) {
        const props = readPartInstanceProps(child)
        if (props && doc.parts[props.ref]) count += expandedPartSize(doc, props.ref)
      }
      const depth = top.depth + 1
      if (depth > TEMPLATE_LIMITS.maxDepth && !depthReported) {
        depthReported = true
        limit('maxDepth', `nodes.${c}`, `depth ${depth} on page ${page.id}`)
      }
      stack.push({ id: c, i: 0, depth })
    }
    if (count > TEMPLATE_LIMITS.maxNodesPerPage) {
      limit('maxNodesPerPage', `pages.${page.id}`, `${count} nodes on page ${page.id}`)
    }
  }
  // Part subtrees are reachable through their parts, not through pages (VTB-150).
  for (const part of Object.values(doc.parts)) {
    for (const id of subtreeIds(doc.nodes, part.root)) reachable.add(id)
  }
  for (const id of ids) {
    if (!reachable.has(id) && !parent.has(id)) {
      warnings.push({
        code: 'unreachable-node',
        path: `nodes.${id}`,
        nodeId: id,
        message: `node ${id} is not on any page`,
      })
    }
  }

  for (const issue of validateActions(doc, opts.dependencies)) {
    err({ code: issue.code, path: issue.path, nodeId: issue.nodeId, message: issue.message })
  }

  for (const issue of validateParts(doc)) {
    err({ code: issue.code, path: issue.path, nodeId: issue.nodeId, message: issue.message })
  }

  // Registry checks.
  if (opts.kinds) {
    for (const id of ids) {
      const n = doc.nodes[id]
      const info = opts.kinds(n.kind)
      if (!info) {
        const issue: ValidationIssue = {
          code: 'unknown-kind',
          path: `nodes.${id}.kind`,
          nodeId: id,
          message: `node ${id} has unknown kind "${n.kind}"`,
        }
        if (mode === 'publish') err(issue)
        else warnings.push(issue)
        continue
      }
      if (!info.acceptsChildren && n.children.length > 0) {
        err({
          code: 'leaf-with-children',
          path: `nodes.${id}.children`,
          nodeId: id,
          message: `kind "${n.kind}" cannot have children (node ${id})`,
        })
      }
      const bad = info.checkProps?.(n.props)
      if (bad) {
        err({
          code: 'bad-props',
          path: `nodes.${id}.props`,
          nodeId: id,
          message: `node ${id}: ${bad}`,
        })
      }
    }
  }

  // References: style layers, breakpoints in hidden maps and declarations.
  const bpIds = new Set(doc.breakpoints.map((b) => b.id))
  for (const id of ids) {
    const n = doc.nodes[id]
    for (const ref of n.styleRefs) {
      if (!doc.styleLayers[ref]) {
        err({
          code: 'unknown-style-ref',
          path: `nodes.${id}.styleRefs`,
          nodeId: id,
          message: `node ${id} refers to missing style layer ${ref}`,
        })
      }
    }
    for (const bp of Object.keys(n.hidden)) {
      if (!bpIds.has(bp)) {
        err({
          code: 'unknown-breakpoint',
          path: `nodes.${id}.hidden.${bp}`,
          nodeId: id,
          message: `node ${id} hides on unknown breakpoint ${bp}`,
        })
      }
    }
  }
  const seenNames = new Map<string, string>()
  for (const [lid, layer] of Object.entries(doc.styleLayers)) {
    for (const d of layer.declarations) {
      if (d.breakpoint && !bpIds.has(d.breakpoint)) {
        err({
          code: 'unknown-breakpoint',
          path: `styleLayers.${lid}`,
          message: `layer ${lid} declares on unknown breakpoint ${d.breakpoint}`,
        })
      }
    }
    if (layer.type === 'local' && (!layer.nodeId || !doc.nodes[layer.nodeId])) {
      err({
        code: 'unknown-style-ref',
        path: `styleLayers.${lid}.nodeId`,
        message: `local layer ${lid} has no existing owner node`,
      })
    }
    if (layer.type === 'token' && layer.name) {
      const key = layer.name.normalize('NFC')
      if (seenNames.has(key)) {
        err({
          code: 'duplicate-token-name',
          path: `styleLayers.${lid}.name`,
          message: `token name "${key}" is used by ${seenNames.get(key)} and ${lid}`,
        })
      }
      seenNames.set(key, lid)
    }
  }
  for (const [name, lid] of Object.entries(doc.tokens)) {
    if (!doc.styleLayers[lid]) {
      err({
        code: 'token-target-missing',
        path: `tokens.${name}`,
        message: `token "${name}" points to missing layer ${lid}`,
      })
    }
  }
  for (const v of Object.values(doc.variables)) {
    if (!doc.nodes[v.scope]) {
      err({
        code: 'unknown-variable-scope',
        path: `variables.${v.id}.scope`,
        message: `variable ${v.id} is scoped to missing node ${v.scope}`,
      })
    }
  }
  for (const b of Object.values(doc.bindings)) {
    if (!doc.nodes[b.nodeId]) {
      err({
        code: 'unknown-binding-node',
        path: `bindings.${b.id}.nodeId`,
        message: `binding ${b.id} targets missing node ${b.nodeId}`,
      })
    }
  }

  return { ok: errors.length === 0, errors, warnings }
}

/** Count nodes reachable from a page root. Used by limits and the navigator. */
export function countPageNodes(doc: TemplateDocument, root: string): number {
  const seen = new Set<string>()
  const stack = [root]
  while (stack.length) {
    const id = stack.pop() as string
    if (seen.has(id) || !doc.nodes[id]) continue
    seen.add(id)
    for (const c of doc.nodes[id].children) stack.push(c)
  }
  return seen.size
}
