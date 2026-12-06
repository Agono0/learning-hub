import { describe, expect, it } from 'vitest'
import {
  computeRowFormulas,
  formulaOrder,
  type FormulaContext,
  type FormulaPropertyLike,
} from '../src/databases/formula/index'

const f = (id: string, name: string, formula: string): FormulaPropertyLike => ({
  id,
  name,
  type: 'formula',
  config: { formula },
})
const base = (properties: FormulaPropertyLike[]): FormulaContext => ({
  row: { id: 'row-1', title: 'T', values: { n: 5 }, createdAt: 0, updatedAt: 0 },
  properties: [{ id: 'n', name: 'N', type: 'number' }, ...properties],
  now: 0,
  timeZone: 'UTC',
  weekStart: 'monday',
})

describe('formula recompute', () => {
  it('evaluates dependencies before dependents regardless of declaration order', () => {
    const ctx = base([f('b', 'B', 'prop("A") * 2'), f('a', 'A', 'prop("N") + 1')])
    expect(formulaOrder(ctx.properties).order).toEqual(['a', 'b'])
    const out = computeRowFormulas(ctx)
    expect(out.a).toEqual({ ok: true, value: 6 })
    expect(out.b).toEqual({ ok: true, value: 12 })
  })

  it('marks formulas in a loop with #CYCLE and keeps the rest working', () => {
    const ctx = base([f('a', 'A', 'prop("B")'), f('b', 'B', 'prop("A")'), f('c', 'C', '1 + 1')])
    const out = computeRowFormulas(ctx)
    expect(!out.a?.ok && out.a?.error.label).toBe('#CYCLE')
    expect(!out.b?.ok && out.b?.error.label).toBe('#CYCLE')
    expect(out.c).toEqual({ ok: true, value: 2 })
  })

  it('reports a parse error on the broken formula only', () => {
    const out = computeRowFormulas(base([f('a', 'A', '1 +'), f('b', 'B', '2')]))
    expect(!out.a?.ok && out.a?.error.label).toBe('#PARSE')
    expect(out.b).toEqual({ ok: true, value: 2 })
  })

  it('reuses parsed formulas through the cache', () => {
    const cache = new Map()
    const ctx = base([f('a', 'A', 'prop("N") + 1')])
    computeRowFormulas(ctx, cache)
    computeRowFormulas(ctx, cache)
    expect(cache.size).toBe(1)
  })
})
