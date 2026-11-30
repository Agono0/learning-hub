import { describe, expect, it } from 'vitest'
import {
  EXPR_LIMITS,
  countSourceCalls,
  evaluateBinding,
  evaluateExpr,
  exprSchema,
  learnerValue,
  measureExpr,
  parseTemplateDocument,
  typeOfExpr,
  validateBindings,
  visibleVariables,
  type EvalEnv,
  type Expr,
  type TemplateDocument,
} from '../src/template-doc'
import { DATA_SOURCES, checkSourceCall, MAX_SOURCE_CALLS_PER_PAGE } from '../src/template-runtime'

const R = 'r'.repeat(21)
const A = 'a'.repeat(21)
const B = 'b'.repeat(21)
const C = 'c'.repeat(21)

const lit = (value: string | number | boolean): Expr => ({ op: 'lit', value })
const env = (
  variables: EvalEnv['variables'] = {},
  source: EvalEnv['source'] = () => ({ status: 'error' }),
): EvalEnv => ({
  variables,
  source,
})

function doc(extra: Record<string, unknown> = {}): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'container', children: [A, B] },
      [A]: { id: A, kind: 'text', children: [C] },
      [B]: { id: B, kind: 'text' },
      [C]: { id: C, kind: 'text' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    ...extra,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('expression evaluation', () => {
  it('does arithmetic, comparison, logic and if', () => {
    expect(
      evaluateExpr({ op: 'add', a: lit(1), b: { op: 'mul', a: lit(2), b: lit(3) } }, env()),
    ).toMatchObject({ ok: true, value: 7 })
    expect(evaluateExpr({ op: 'gt', a: lit(3), b: lit(2) }, env())).toMatchObject({ value: true })
    expect(
      evaluateExpr({ op: 'and', a: lit(true), b: { op: 'not', a: lit(false) } }, env()),
    ).toMatchObject({ value: true })
    expect(
      evaluateExpr({ op: 'if', cond: lit(false), then: lit('a'), else: lit('b') }, env()),
    ).toMatchObject({ value: 'b' })
    expect(evaluateExpr({ op: 'add', a: lit('a'), b: lit('b') }, env())).toMatchObject({
      value: 'ab',
    })
  })
  it('counts and joins lists and formats', () => {
    const e = env({ xs: ['a', 'b', 'c'] })
    expect(evaluateExpr({ op: 'count', a: { op: 'var', id: 'xs' } }, e)).toMatchObject({ value: 3 })
    expect(evaluateExpr({ op: 'join', a: { op: 'var', id: 'xs' }, sep: '-' }, e)).toMatchObject({
      value: 'a-b-c',
    })
    expect(evaluateExpr({ op: 'format', kind: 'percent', a: lit(0.256) }, e)).toMatchObject({
      value: '26%',
    })
    const loc: EvalEnv = { ...e, formatNumber: (n) => `#${n}` }
    expect(evaluateExpr({ op: 'format', kind: 'number', a: lit(5) }, loc)).toMatchObject({
      value: '#5',
    })
  })
  it('reports errors as codes: divide, type, missing, empty, source', () => {
    expect(evaluateExpr({ op: 'div', a: lit(1), b: lit(0) }, env())).toMatchObject({
      ok: false,
      error: 'divide',
    })
    expect(evaluateExpr({ op: 'sub', a: lit('a'), b: lit(1) }, env())).toMatchObject({
      ok: false,
      error: 'type',
    })
    expect(evaluateExpr({ op: 'var', id: 'nope' }, env())).toMatchObject({
      ok: false,
      error: 'missing',
    })
    expect(
      evaluateExpr(
        { op: 'src', id: 'streak.current' },
        env({}, () => ({ status: 'empty' })),
      ),
    ).toMatchObject({ error: 'empty' })
    expect(evaluateExpr({ op: 'src', id: 'streak.current' }, env())).toMatchObject({
      error: 'source',
    })
  })
  it('short-circuits and/or', () => {
    let calls = 0
    const src: EvalEnv['source'] = () => {
      calls++
      return { status: 'ok', value: true }
    }
    evaluateExpr({ op: 'and', a: lit(false), b: { op: 'src', id: 'x' } }, env({}, src))
    evaluateExpr({ op: 'or', a: lit(true), b: { op: 'src', id: 'x' } }, env({}, src))
    expect(calls).toBe(0)
  })
  it('refuses an expression over the node or depth limit', () => {
    let e: Expr = lit(1)
    for (let i = 0; i < EXPR_LIMITS.maxSteps + 10; i++) e = { op: 'add', a: e, b: lit(1) }
    expect(evaluateExpr(e, env())).toMatchObject({ ok: false, error: 'limits', steps: 0 })
  })
  it('random expressions never exceed the step limit', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
    const make = (d: number): Expr => {
      if (d === 0 || rnd() < 0.2) return lit(Math.floor(rnd() * 10))
      const ops = ['add', 'sub', 'mul', 'div', 'lt', 'eq'] as const
      return { op: ops[Math.floor(rnd() * ops.length)], a: make(d - 1), b: make(d - 1) }
    }
    for (let i = 0; i < 200; i++) {
      const r = evaluateExpr(make(5), env())
      expect(r.steps).toBeLessThanOrEqual(EXPR_LIMITS.maxSteps)
    }
  })
  it('rejects unknown operations and extra keys in the schema', () => {
    expect(exprSchema.safeParse({ op: 'eval', code: 'x' }).success).toBe(false)
    expect(exprSchema.safeParse({ op: 'lit', value: 1, extra: 1 }).success).toBe(false)
    expect(exprSchema.safeParse({ op: 'add', a: lit(1), b: lit(2) }).success).toBe(true)
  })
})

describe('type checking', () => {
  const ctx = {
    variables: { n: 'number', t: 'text', xs: 'list', d: 'date', ok: 'boolean' } as const,
  }
  const type = (e: Expr) => typeOfExpr(e, ctx)
  it('infers types', () => {
    expect(type({ op: 'add', a: lit(1), b: lit(2) })).toEqual({ ok: true, type: 'number' })
    expect(type({ op: 'gt', a: { op: 'var', id: 'n' }, b: lit(2) })).toEqual({
      ok: true,
      type: 'boolean',
    })
    expect(type({ op: 'format', kind: 'date', a: { op: 'var', id: 'd' } })).toEqual({
      ok: true,
      type: 'text',
    })
    expect(type({ op: 'src', id: 'reviews.dueToday' })).toEqual({ ok: true, type: 'number' })
    expect(type({ op: 'src', id: 'deck.accuracy', args: { deckRef: 'abc' } })).toEqual({
      ok: true,
      type: 'number',
    })
  })
  it('rejects mismatches', () => {
    for (const e of [
      { op: 'add', a: lit(1), b: lit('a') },
      { op: 'eq', a: lit(1), b: lit('1') },
      { op: 'and', a: lit(1), b: lit(true) },
      { op: 'if', cond: lit(true), then: lit(1), else: lit('a') },
      { op: 'count', a: lit(1) },
      { op: 'format', kind: 'date', a: lit(1) },
      { op: 'var', id: 'ghost' },
      { op: 'src', id: 'nope.nope' },
      { op: 'src', id: 'deck.accuracy' },
      { op: 'src', id: 'deck.accuracy', args: { deckRef: 5 } },
      { op: 'lt', a: lit(true), b: lit(false) },
    ] as Expr[]) {
      expect(type(e).ok).toBe(false)
    }
  })
  it('enforces node and depth limits', () => {
    let wide: Expr = lit(1)
    for (let i = 0; i < 40; i++) wide = { op: 'add', a: wide, b: lit(1) }
    expect(measureExpr(wide).nodes).toBe(81)
    expect(typeOfExpr(wide, ctx)).toMatchObject({ ok: false })
    let deep: Expr = lit(1)
    for (let i = 0; i < EXPR_LIMITS.maxDepth; i++) deep = { op: 'not', a: deep }
    expect((typeOfExpr(deep, ctx) as { error?: string }).error).toContain('deep')
  })
})

describe('data sources', () => {
  it('checks calls against the registry', () => {
    expect(checkSourceCall('streak.current', undefined)).toBeNull()
    expect(checkSourceCall('streak.current', { a: 1 })).toContain('no argument')
    expect(checkSourceCall('missing', {})).toContain('unknown')
  })
  it('lists only read-only aggregates in the first wave', () => {
    for (const s of Object.values(DATA_SOURCES)) {
      expect(s.privacy).toBe('aggregate')
      expect(s.capability).toBe('readLearnerData')
    }
  })
})

describe('variables and bindings', () => {
  const variables = {
    vr: { id: 'vr', name: 'rootvar', type: 'number', scope: R, initial: 0 },
    va: { id: 'va', name: 'avar', type: 'text', scope: A, initial: '' },
  }
  it('scopes a variable to its node and descendants only', () => {
    const d = doc({ variables })
    expect(visibleVariables(d, C)).toEqual({ vr: 'number', va: 'text' })
    expect(visibleVariables(d, A)).toEqual({ vr: 'number', va: 'text' })
    expect(visibleVariables(d, B)).toEqual({ vr: 'number' })
    expect(visibleVariables(d, R)).toEqual({ vr: 'number' })
  })
  const propType = (kind: string, prop: string) =>
    kind === 'text' && prop === 'label'
      ? ('text' as const)
      : kind === 'text' && prop === 'count'
        ? ('number' as const)
        : undefined
  it('type-checks bindings at validation', () => {
    const good = doc({
      variables,
      bindings: { b1: { id: 'b1', nodeId: C, prop: 'label', expr: { op: 'var', id: 'va' } } },
    })
    expect(validateBindings(good, propType)).toEqual([])
    const wrongType = doc({
      variables,
      bindings: { b1: { id: 'b1', nodeId: C, prop: 'count', expr: { op: 'var', id: 'va' } } },
    })
    expect(validateBindings(wrongType, propType)[0].message).toContain('expects number')
    const outOfScope = doc({
      variables,
      bindings: { b1: { id: 'b1', nodeId: B, prop: 'label', expr: { op: 'var', id: 'va' } } },
    })
    expect(validateBindings(outOfScope, propType)[0].message).toContain('not visible')
    const unbindable = doc({
      variables,
      bindings: { b1: { id: 'b1', nodeId: B, prop: 'secret', expr: lit(1) } },
    })
    expect(validateBindings(unbindable, propType)[0].message).toContain('cannot be bound')
    const invalid = doc({
      variables,
      bindings: { b1: { id: 'b1', nodeId: B, prop: 'label', expr: { op: 'eval' } } },
    })
    expect(validateBindings(invalid, propType)[0].message).toContain('invalid expression')
  })
  it('shows the fallback to a learner and keeps the error for the builder', () => {
    const d = doc({
      bindings: {
        b1: {
          id: 'b1',
          nodeId: B,
          prop: 'count',
          expr: { op: 'src', id: 'streak.current' },
          fallback: 0,
        },
      },
    })
    const b = d.bindings.b1
    const failing = evaluateBinding(
      b,
      env({}, () => ({ status: 'error' })),
    )
    expect(failing).toEqual({ value: 0, error: 'source' })
    expect(learnerValue(failing)).toBe(0)
    const ok = evaluateBinding(
      b,
      env({}, () => ({ status: 'ok', value: 12 })),
    )
    expect(ok).toEqual({ value: 12 })
  })
  it('counts distinct source calls for the page budget', () => {
    const bindings: Record<string, unknown> = {}
    for (let i = 0; i < 25; i++) {
      bindings[`b${i}`] = {
        id: `b${i}`,
        nodeId: B,
        prop: 'count',
        expr: { op: 'src', id: 'deck.accuracy', args: { deckRef: `d${i}` } },
      }
    }
    bindings.dup = {
      id: 'dup',
      nodeId: B,
      prop: 'count',
      expr: { op: 'src', id: 'deck.accuracy', args: { deckRef: 'd0' } },
    }
    expect(countSourceCalls(doc({ bindings }))).toBe(25)
    expect(25).toBeGreaterThan(MAX_SOURCE_CALLS_PER_PAGE)
  })
})
