import { describe, expect, it } from 'vitest'
import {
  evaluateFormula,
  parseFormula,
  type FormulaContext,
  type FormulaPropertyLike,
} from '../src/databases/formula/index'

/**
 * DBS-062.3: random input must never crash or hang the parser or the evaluator.
 * The generator is seeded so a failure is reproducible.
 */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 0x1_0000_0000
  }
}

const ALPHABET = [
  '1',
  '2.5',
  '٠',
  '"a"',
  "'b'",
  '“c”',
  'prop("Amount")',
  'prop("Notes")',
  'true',
  'false',
  'null',
  'and',
  'or',
  'not',
  '+',
  '-',
  '*',
  '/',
  '%',
  '^',
  '==',
  '!=',
  '<',
  '>=',
  '(',
  ')',
  '[',
  ']',
  ',',
  '.',
  '=>',
  'x',
  'sum',
  'if',
  'map',
  '//comment\n',
  ' ',
]

const properties: FormulaPropertyLike[] = [
  { id: 'p-amount', name: 'Amount', type: 'number' },
  { id: 'p-notes', name: 'Notes', type: 'text' },
]

const context: FormulaContext = {
  row: {
    id: 'row-1',
    title: 'Row',
    values: { 'p-amount': 3, 'p-notes': 'text' },
    createdAt: 0,
    updatedAt: 0,
  },
  properties,
  now: Date.parse('2026-11-01T00:00:00Z'),
  timeZone: 'Africa/Cairo',
  weekStart: 'monday',
  locale: 'en',
  stepBudget: 500,
  depthLimit: 20,
}

function randomFormula(random: () => number): string {
  const parts: string[] = []
  const length = Math.floor(random() * 12)
  for (let index = 0; index < length; index += 1) {
    parts.push(ALPHABET[Math.floor(random() * ALPHABET.length)] as string)
  }
  return parts.join(' ')
}

describe('formula fuzz', () => {
  it('parses 5,000 random formulas without throwing', () => {
    const random = seededRandom(0x5eed)
    const started = Date.now()
    for (let index = 0; index < 5_000; index += 1) {
      const text = randomFormula(random)
      const parsed = parseFormula(text)
      expect(parsed.ok === true || parsed.ok === false).toBe(true)
    }
    expect(Date.now() - started).toBeLessThan(10_000)
  })

  it('evaluates every parseable random formula within the budget', () => {
    const random = seededRandom(0xc0ffee)
    for (let index = 0; index < 2_000; index += 1) {
      const parsed = parseFormula(randomFormula(random))
      if (!parsed.ok) continue
      const result = evaluateFormula(parsed.formula.ast, context)
      expect(result.ok === true || result.ok === false).toBe(true)
    }
  })

  it('reports deep nesting as a parse error instead of overflowing the stack', () => {
    const deep = `${'('.repeat(5_000)}1${')'.repeat(5_000)}`
    const parsed = parseFormula(deep)
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error.code).toBe('parse_error')
  })

  it('keeps a 10 KB formula fast to parse', () => {
    const text = Array.from({ length: 2_000 }, (_, index) => `${index} + 1`).join(' + ')
    expect(text.length).toBeGreaterThan(10_000)
    const started = Date.now()
    const parsed = parseFormula(text)
    expect(parsed.ok).toBe(true)
    expect(Date.now() - started).toBeLessThan(200)
  })
})
