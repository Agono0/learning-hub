import { describe, expect, it } from 'vitest'
import {
  evaluateFormulaText,
  parseFormula,
  rewritePropertyReference,
  type FormulaContext,
} from '../src/databases/formula/index'

const ctx: FormulaContext = {
  row: { id: 'row-1', title: 'T', values: {}, createdAt: 0, updatedAt: 0 },
  properties: [{ id: 'p1', name: 'Amount', type: 'number' }],
  now: Date.parse('2026-11-01T00:00:00Z'),
  timeZone: 'UTC',
  weekStart: 'monday',
}

function run(text: string) {
  return evaluateFormulaText(text, ctx)
}

describe('formula edge cases', () => {
  it('keeps escaped quotes inside strings', () => {
    const r = run('"a\\"b"')
    expect(r.ok && r.value).toBe('a"b')
  })

  it('skips line and block comments', () => {
    const r = run('1 /* mid */ + 2 // end')
    expect(r.ok && r.value).toBe(3)
  })

  it('reports an unterminated block comment', () => {
    const p = parseFormula('1 + /* oops')
    expect(p.ok).toBe(false)
    if (!p.ok) expect(p.error.message).toContain('comment')
  })

  it('rejects methods written without parentheses', () => {
    expect(parseFormula('[1].first').ok).toBe(false)
  })

  it('treats a missing numeric cell as an empty value in text concat', () => {
    const r = run('concat("x", prop("Amount"))')
    expect(r.ok && r.value).toBe('x')
  })

  it('refuses regular expressions over 200 characters', () => {
    const r = run(`test("a", "${'a'.repeat(201)}")`)
    expect(r.ok).toBe(false)
  })

  it('rejects an invalid regular expression as #VALUE', () => {
    const r = run('test("a", "(")')
    expect(!r.ok && r.error.label).toBe('#VALUE')
  })

  it('stops a nested lambda chain at the step budget', () => {
    const r = evaluateFormulaText('map([1,2,3,4,5,6,7,8,9,10], x => x * 2)', {
      ...ctx,
      stepBudget: 10,
    })
    expect(!r.ok && r.error.label).toBe('#BUDGET')
  })

  it('does not rewrite a reference inside a plain string', () => {
    const r = rewritePropertyReference('"prop(\\"Amount\\")"', 'Amount', 'Total')
    expect(r.ok && r.replaced).toBe(0)
  })

  it('compares dates across time zone offsets by instant', () => {
    const r = run('parseDate("2026-03-15T10:00:00+02:00") == parseDate("2026-03-15T08:00:00Z")')
    expect(r.ok && r.value).toBe(true)
  })
})
