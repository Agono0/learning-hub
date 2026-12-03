import { describe, expect, it } from 'vitest'
import { DEFAULT_BUDGET_KB, overBudget, summarizeRouteSizes } from './check-bundle-budget.mjs'

const sizes = { 'chunks/a.js': 1000, 'chunks/b.js': 500, 'chunks/big.js': 2_000_000 }

describe('summarizeRouteSizes', () => {
  it('sums a route once per distinct chunk', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/a': ['chunks/a.js', 'chunks/a.js', 'chunks/b.js'] } },
      (f) => sizes[f] ?? null,
    )
    expect(rows).toEqual([{ route: '/a', bytes: 1500, chunks: 2, missing: 0 }])
  })

  it('counts a chunk it cannot read instead of guessing a size', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/a': ['chunks/a.js', 'chunks/gone.js'] } },
      (f) => sizes[f] ?? null,
    )
    expect(rows[0].missing).toBe(1)
    expect(rows[0].bytes).toBe(1000)
  })

  it('orders the heaviest route first and tolerates an empty manifest', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/light': ['chunks/a.js'], '/heavy': ['chunks/big.js'] } },
      (f) => sizes[f] ?? null,
    )
    expect(rows.map((r) => r.route)).toEqual(['/heavy', '/light'])
    expect(summarizeRouteSizes({}, () => 0)).toEqual([])
    expect(summarizeRouteSizes(null, () => 0)).toEqual([])
  })
})

describe('overBudget', () => {
  it('flags only routes past the budget and keeps the heaviest first', () => {
    const rows = summarizeRouteSizes(
      { pages: { '/ok': ['chunks/a.js'], '/over': ['chunks/big.js'] } },
      (f) => sizes[f] ?? null,
    )
    expect(overBudget(rows, 1200).map((r) => r.route)).toEqual(['/over'])
    expect(overBudget(rows, 3000)).toEqual([])
  })

  it('has a default budget that a normal route fits under', () => {
    expect(DEFAULT_BUDGET_KB).toBeGreaterThan(500)
  })
})
