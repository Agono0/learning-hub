/**
 * Binding expressions (VTB-140): a closed, pure, bounded language. No loops,
 * no user functions, no property access. Operations are arithmetic,
 * comparison, and, or, not, if, format, count and join. An expression has at
 * most 64 nodes and depth 8, and evaluation stops at 10,000 steps.
 */
import { z } from 'zod'
import {
  DATA_SOURCES,
  checkSourceCall,
  type SourceResult,
  type ValueType,
} from '../template-runtime/data-sources'

export const EXPR_LIMITS = { maxNodes: 64, maxDepth: 8, maxSteps: 10000 } as const

export type Expr =
  | { op: 'lit'; value: string | number | boolean | null }
  | { op: 'var'; id: string }
  | { op: 'src'; id: string; args?: Record<string, string | number | boolean> }
  | {
      op: 'add' | 'sub' | 'mul' | 'div' | 'eq' | 'neq' | 'lt' | 'lte' | 'gt' | 'gte' | 'and' | 'or'
      a: Expr
      b: Expr
    }
  | { op: 'not'; a: Expr }
  | { op: 'if'; cond: Expr; then: Expr; else: Expr }
  | { op: 'format'; kind: 'number' | 'percent' | 'date'; a: Expr }
  | { op: 'count'; a: Expr }
  | { op: 'join'; a: Expr; sep: string }

const BINARY = [
  'add',
  'sub',
  'mul',
  'div',
  'eq',
  'neq',
  'lt',
  'lte',
  'gt',
  'gte',
  'and',
  'or',
] as const

const idStr = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/)

export const exprSchema: z.ZodType<Expr> = z.lazy(() =>
  z.union([
    z
      .object({
        op: z.literal('lit'),
        value: z.union([z.string().max(2000), z.number().finite(), z.boolean(), z.null()]),
      })
      .strict(),
    z.object({ op: z.literal('var'), id: idStr }).strict(),
    z
      .object({
        op: z.literal('src'),
        id: z.string().min(1).max(60),
        args: z
          .record(z.string(), z.union([z.string().max(200), z.number().finite(), z.boolean()]))
          .optional(),
      })
      .strict(),
    z.object({ op: z.enum(BINARY), a: exprSchema, b: exprSchema }).strict(),
    z.object({ op: z.literal('not'), a: exprSchema }).strict(),
    z
      .object({ op: z.literal('if'), cond: exprSchema, then: exprSchema, else: exprSchema })
      .strict(),
    z
      .object({
        op: z.literal('format'),
        kind: z.enum(['number', 'percent', 'date']),
        a: exprSchema,
      })
      .strict(),
    z.object({ op: z.literal('count'), a: exprSchema }).strict(),
    z.object({ op: z.literal('join'), a: exprSchema, sep: z.string().max(20) }).strict(),
  ]),
) as z.ZodType<Expr>

function children(e: Expr): Expr[] {
  switch (e.op) {
    case 'lit':
    case 'var':
    case 'src':
      return []
    case 'not':
    case 'format':
    case 'count':
    case 'join':
      return [e.a]
    case 'if':
      return [e.cond, e.then, e.else]
    default:
      return [e.a, e.b]
  }
}

/** Node count and depth of an expression, computed without recursion limits. */
export function measureExpr(e: Expr): { nodes: number; depth: number } {
  let nodes = 0
  let depth = 0
  const stack: { e: Expr; d: number }[] = [{ e, d: 1 }]
  while (stack.length) {
    const { e: cur, d } = stack.pop() as { e: Expr; d: number }
    nodes++
    if (d > depth) depth = d
    for (const c of children(cur)) stack.push({ e: c, d: d + 1 })
  }
  return { nodes, depth }
}

export interface ExprContext {
  /** Variable types visible at the binding's node. */
  variables: Readonly<Record<string, ValueType>>
}

export type TypeResult = { ok: true; type: ValueType } | { ok: false; error: string }

const bad = (error: string): TypeResult => ({ ok: false, error })

/** Static type check (VTB-140 rule 5): mismatches fail at validation, not at render. */
export function typeOfExpr(e: Expr, ctx: ExprContext): TypeResult {
  const m = measureExpr(e)
  if (m.nodes > EXPR_LIMITS.maxNodes)
    return bad(`expression has ${m.nodes} nodes, the limit is ${EXPR_LIMITS.maxNodes}`)
  if (m.depth > EXPR_LIMITS.maxDepth)
    return bad(`expression is ${m.depth} deep, the limit is ${EXPR_LIMITS.maxDepth}`)
  return typeRec(e, ctx)
}

function typeRec(e: Expr, ctx: ExprContext): TypeResult {
  switch (e.op) {
    case 'lit':
      if (typeof e.value === 'number') return { ok: true, type: 'number' }
      if (typeof e.value === 'boolean') return { ok: true, type: 'boolean' }
      return { ok: true, type: 'text' }
    case 'var': {
      const t = ctx.variables[e.id]
      return t ? { ok: true, type: t } : bad(`variable "${e.id}" is not visible here`)
    }
    case 'src': {
      const problem = checkSourceCall(e.id, e.args)
      if (problem) return bad(problem)
      return { ok: true, type: DATA_SOURCES[e.id].result }
    }
    case 'add':
    case 'sub':
    case 'mul':
    case 'div': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      const b = typeRec(e.b, ctx)
      if (!b.ok) return b
      if (e.op === 'add' && a.type === 'text' && b.type === 'text')
        return { ok: true, type: 'text' }
      if (a.type !== 'number' || b.type !== 'number')
        return bad(`${e.op} needs two numbers (got ${a.type} and ${b.type})`)
      return { ok: true, type: 'number' }
    }
    case 'eq':
    case 'neq':
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      const b = typeRec(e.b, ctx)
      if (!b.ok) return b
      if (a.type !== b.type) return bad(`${e.op} compares ${a.type} with ${b.type}`)
      if (a.type === 'list') return bad('lists cannot be compared')
      if (e.op !== 'eq' && e.op !== 'neq' && a.type === 'boolean')
        return bad(`${e.op} does not apply to booleans`)
      return { ok: true, type: 'boolean' }
    }
    case 'and':
    case 'or': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      const b = typeRec(e.b, ctx)
      if (!b.ok) return b
      if (a.type !== 'boolean' || b.type !== 'boolean') return bad(`${e.op} needs two booleans`)
      return { ok: true, type: 'boolean' }
    }
    case 'not': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      return a.type === 'boolean' ? a : bad('not needs a boolean')
    }
    case 'if': {
      const c = typeRec(e.cond, ctx)
      if (!c.ok) return c
      if (c.type !== 'boolean') return bad('if needs a boolean condition')
      const t = typeRec(e.then, ctx)
      if (!t.ok) return t
      const f = typeRec(e.else, ctx)
      if (!f.ok) return f
      return t.type === f.type ? t : bad(`if branches differ (${t.type} and ${f.type})`)
    }
    case 'format': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      if (e.kind === 'date' ? a.type !== 'date' : a.type !== 'number') {
        return bad(`format ${e.kind} needs a ${e.kind === 'date' ? 'date' : 'number'}`)
      }
      return { ok: true, type: 'text' }
    }
    case 'count': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      return a.type === 'list' ? { ok: true, type: 'number' } : bad('count needs a list')
    }
    case 'join': {
      const a = typeRec(e.a, ctx)
      if (!a.ok) return a
      return a.type === 'list' ? { ok: true, type: 'text' } : bad('join needs a list')
    }
  }
}

export type Value = string | number | boolean | null | unknown[]

export interface EvalEnv {
  variables: Readonly<Record<string, Value>>
  /** Read a data source. Must be synchronous: the runtime prefetches results. */
  source: (id: string, args: Record<string, string | number | boolean>) => SourceResult
  /** Locale hooks for `format`; the renderer supplies learner settings. */
  formatNumber?: (n: number, kind: 'number' | 'percent') => string
  formatDate?: (iso: string) => string
}

export type EvalResult =
  | { ok: true; value: Value; steps: number }
  | {
      ok: false
      error: 'steps' | 'limits' | 'type' | 'empty' | 'source' | 'divide' | 'missing'
      steps: number
    }

/** Evaluate an expression. Pure and bounded: stops at 10,000 steps. */
export function evaluateExpr(e: Expr, env: EvalEnv): EvalResult {
  let steps = 0
  const size = measureExpr(e)
  if (size.nodes > EXPR_LIMITS.maxNodes || size.depth > EXPR_LIMITS.maxDepth) {
    return { ok: false, error: 'limits', steps }
  }
  type Fail = Exclude<EvalResult, { ok: true }>['error']
  class Stop extends Error {
    constructor(readonly code: Fail) {
      super(code)
    }
  }
  const go = (x: Expr): Value => {
    if (++steps > EXPR_LIMITS.maxSteps) throw new Stop('steps')
    switch (x.op) {
      case 'lit':
        return x.value
      case 'var': {
        // `Object.hasOwn`, not `in`: `in` walks the prototype chain, so `constructor`, `toString`
        // and `__proto__` read as supplied variables and the value that came back was a function off
        // `Object.prototype` rather than anything the template was given.
        if (!Object.hasOwn(env.variables, x.id)) throw new Stop('missing')
        return env.variables[x.id]
      }
      case 'src': {
        const r = env.source(x.id, x.args ?? {})
        if (r.status === 'empty') throw new Stop('empty')
        if (r.status === 'error') throw new Stop('source')
        return r.value as Value
      }
      case 'not':
        return !go(x.a)
      case 'if':
        return go(x.cond) ? go(x.then) : go(x.else)
      case 'and': {
        const a = go(x.a)
        return a ? Boolean(go(x.b)) : false
      }
      case 'or': {
        const a = go(x.a)
        return a ? true : Boolean(go(x.b))
      }
      case 'count': {
        const a = go(x.a)
        if (!Array.isArray(a)) throw new Stop('type')
        return a.length
      }
      case 'join': {
        const a = go(x.a)
        if (!Array.isArray(a)) throw new Stop('type')
        return a.map((v) => String(v)).join(x.sep)
      }
      case 'format': {
        const a = go(x.a)
        if (x.kind === 'date') {
          if (typeof a !== 'string') throw new Stop('type')
          return env.formatDate ? env.formatDate(a) : a
        }
        if (typeof a !== 'number') throw new Stop('type')
        if (env.formatNumber) return env.formatNumber(a, x.kind)
        return x.kind === 'percent' ? `${Math.round(a * 100)}%` : String(a)
      }
      default: {
        const a = go(x.a)
        const b = go(x.b)
        switch (x.op) {
          case 'add':
            if (typeof a === 'string' && typeof b === 'string') return a + b
          // fallthrough
          case 'sub':
          case 'mul':
          case 'div': {
            if (typeof a !== 'number' || typeof b !== 'number') throw new Stop('type')
            if (x.op === 'add') return a + b
            if (x.op === 'sub') return a - b
            if (x.op === 'mul') return a * b
            if (b === 0) throw new Stop('divide')
            return a / b
          }
          case 'eq':
            return a === b
          case 'neq':
            return a !== b
          default: {
            if (
              (typeof a !== 'number' || typeof b !== 'number') &&
              (typeof a !== 'string' || typeof b !== 'string')
            ) {
              throw new Stop('type')
            }
            if (x.op === 'lt') return a < b
            if (x.op === 'lte') return a <= b
            if (x.op === 'gt') return a > b
            return a >= b
          }
        }
      }
    }
  }
  try {
    const value = go(e)
    if (typeof value === 'number' && !Number.isFinite(value))
      return { ok: false, error: 'divide', steps }
    return { ok: true, value, steps }
  } catch (err) {
    if (err instanceof Stop) return { ok: false, error: err.code, steps }
    throw err
  }
}
