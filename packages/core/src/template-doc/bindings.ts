/**
 * Variables and bindings (VTB-140). A variable is visible at its scope node
 * and its descendants, never its parent or siblings. A binding connects a prop
 * to an expression and is type-checked against the prop's declared type at
 * validation. At runtime a failure shows the prop's fallback to the learner;
 * the error code is for the builder only.
 */
import { typeOfExpr, evaluateExpr, exprSchema, type EvalEnv, type Value } from './expr'
import type { BindingRecord, TemplateDocument } from './schema'
import type { ValueType } from '../template-runtime/data-sources'

/** Parent map built from the flat node table. */
export function parentMap(doc: TemplateDocument): Map<string, string> {
  const p = new Map<string, string>()
  for (const n of Object.values(doc.nodes)) for (const c of n.children) p.set(c, n.id)
  return p
}

/** Variables visible at a node: scoped to it or to an ancestor. Nearest wins on a name clash. */
export function visibleVariables(
  doc: TemplateDocument,
  nodeId: string,
  parents: Map<string, string> = parentMap(doc),
): Record<string, ValueType> {
  const chain: string[] = []
  let cur: string | undefined = nodeId
  const seen = new Set<string>()
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    chain.push(cur)
    cur = parents.get(cur)
  }
  const out: Record<string, ValueType> = {}
  // Walk from the root down so the nearest scope overwrites.
  for (const scope of chain.reverse()) {
    for (const v of Object.values(doc.variables)) if (v.scope === scope) out[v.id] = v.type
  }
  return out
}

export interface BindingProblem {
  bindingId: string
  message: string
}

/** Declared type of a prop, from the widget registry; undefined when the prop is not bindable. */
export type PropTypeLookup = (kind: string, prop: string) => ValueType | undefined

export function validateBindings(
  doc: TemplateDocument,
  propType: PropTypeLookup,
): BindingProblem[] {
  const out: BindingProblem[] = []
  const parents = parentMap(doc)
  for (const b of Object.values(doc.bindings)) {
    const node = doc.nodes[b.nodeId]
    if (!node) {
      out.push({ bindingId: b.id, message: `binding ${b.id} targets a missing node` })
      continue
    }
    const parsed = exprSchema.safeParse(b.expr)
    if (!parsed.success) {
      out.push({ bindingId: b.id, message: `binding ${b.id} has an invalid expression` })
      continue
    }
    const want = propType(node.kind, b.prop)
    if (!want) {
      out.push({ bindingId: b.id, message: `prop "${b.prop}" of ${node.kind} cannot be bound` })
      continue
    }
    const t = typeOfExpr(parsed.data, { variables: visibleVariables(doc, b.nodeId, parents) })
    if (!t.ok) out.push({ bindingId: b.id, message: t.error })
    else if (t.type !== want) {
      out.push({
        bindingId: b.id,
        message: `binding ${b.id} gives ${t.type} but ${b.prop} expects ${want}`,
      })
    }
  }
  return out
}

export interface BoundValue {
  value: Value
  /** Set when the fallback was used. Show only in the builder (rule 6). */
  error?: string
}

/** Evaluate a binding; on any failure return its fallback with the error code. */
export function evaluateBinding(binding: BindingRecord, env: EvalEnv): BoundValue {
  const parsed = exprSchema.safeParse(binding.expr)
  if (!parsed.success) return { value: binding.fallback, error: 'invalid' }
  const r = evaluateExpr(parsed.data, env)
  if (r.ok) return { value: r.value }
  return { value: binding.fallback, error: r.error }
}

/** Every variable id an expression reads, in a stable order. */
export function exprVariableIds(expr: unknown): string[] {
  const out = new Set<string>()
  const walk = (e: unknown): void => {
    if (!e || typeof e !== 'object') return
    const node = e as Record<string, unknown>
    if (node.op === 'var' && typeof node.id === 'string') out.add(node.id)
    for (const key of ['a', 'b', 'cond', 'then', 'else']) if (key in node) walk(node[key])
    if (node.args && typeof node.args === 'object')
      for (const v of Object.values(node.args as Record<string, unknown>)) walk(v)
  }
  walk(expr)
  return [...out]
}

/**
 * What a delete would break (VTB-230 rule 6): bindings that live on the subtree and
 * bindings elsewhere that read a variable scoped inside it.
 */
export function bindingsBrokenByDelete(doc: TemplateDocument, nodeId: string): BindingProblem[] {
  const gone = new Set<string>()
  const walk = (id: string): void => {
    if (gone.has(id)) return
    gone.add(id)
    for (const c of doc.nodes[id]?.children ?? []) walk(c)
  }
  walk(nodeId)
  const lostVars = new Set(
    Object.values(doc.variables)
      .filter((v) => gone.has(v.scope))
      .map((v) => v.id),
  )
  const out: BindingProblem[] = []
  for (const b of Object.values(doc.bindings)) {
    if (gone.has(b.nodeId)) {
      out.push({ bindingId: b.id, message: `binding on ${b.prop} is deleted with its node` })
      continue
    }
    const used = exprVariableIds(b.expr).filter((id) => lostVars.has(id))
    if (used.length > 0) {
      out.push({
        bindingId: b.id,
        message: `binding on ${b.prop} reads a variable that this delete removes`,
      })
    }
  }
  return out
}

/**
 * Evaluate every binding on one node. Values are what the renderer draws (fallback on
 * failure); errors are keyed by prop and shown only in the builder (rule 6).
 */
export function resolveNodeBindings(
  doc: TemplateDocument,
  nodeId: string,
  env: EvalEnv,
): { values: Record<string, Value>; errors: Record<string, string> } {
  const values: Record<string, Value> = {}
  const errors: Record<string, string> = {}
  for (const b of Object.values(doc.bindings)) {
    if (b.nodeId !== nodeId) continue
    const bound = evaluateBinding(b, env)
    values[b.prop] = bound.value
    if (bound.error) errors[b.prop] = bound.error
  }
  return { values, errors }
}

/** What a learner is allowed to see of a bound value: never the error. */
export function learnerValue(b: BoundValue): Value {
  return b.value
}

/** Distinct data source calls a binding set makes, for the page budget. */
export function countSourceCalls(doc: TemplateDocument): number {
  const keys = new Set<string>()
  const walk = (e: unknown) => {
    if (!e || typeof e !== 'object') return
    const o = e as Record<string, unknown>
    if (o.op === 'src' && typeof o.id === 'string')
      keys.add(`${o.id}:${JSON.stringify(o.args ?? {})}`)
    for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v)
  }
  for (const b of Object.values(doc.bindings)) walk(b.expr)
  return keys.size
}
