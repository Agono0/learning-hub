import { describe, expect, it } from 'vitest'
import {
  detectCycles,
  evaluateFormula,
  evaluateFormulaText,
  inferType,
  normalizeDigits,
  parseFormula,
  referencesOf,
  rewritePropertyReference,
  type FormulaContext,
  type FormulaPropertyLike,
  type FormulaValue,
} from '../src/databases/formula/index'

const properties: FormulaPropertyLike[] = [
  { id: 'p-title', name: 'Title', type: 'title' },
  { id: 'p-amount', name: 'Amount', type: 'number' },
  { id: 'p-notes', name: 'Notes', type: 'text' },
  {
    id: 'p-status',
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'o-done', label: 'Done' },
        { id: 'o-doing', label: 'Doing' },
      ],
    },
  },
  {
    id: 'p-tags',
    name: 'Tags',
    type: 'multi_select',
    config: {
      options: [
        { id: 'o-done', label: 'Done' },
        { id: 'o-doing', label: 'Doing' },
      ],
    },
  },
  { id: 'p-due', name: 'Due', type: 'date' },
  { id: 'p-paid', name: 'Paid', type: 'checkbox' },
  { id: 'p-created', name: 'Created', type: 'created_time' },
]

const row = {
  id: 'row-invoice',
  title: 'Invoice',
  values: {
    'p-amount': 12.5,
    'p-notes': 'hello',
    'p-status': 'o-done',
    'p-tags': ['o-done', 'o-doing'],
    'p-due': { start: '2026-03-15', hasTime: false },
    'p-paid': true,
  },
  createdAt: Date.parse('2026-01-02T03:04:05Z'),
  updatedAt: Date.parse('2026-01-05T06:07:08Z'),
}

function context(overrides: Partial<FormulaContext> = {}): FormulaContext {
  return {
    row,
    properties,
    // 2026-10-31 23:30 UTC is 2026-11-01 01:30 in Cairo.
    now: Date.parse('2026-10-31T23:30:00Z'),
    timeZone: 'Africa/Cairo',
    weekStart: 'monday',
    locale: 'en',
    ...overrides,
  }
}

function valueOf(text: string, overrides: Partial<FormulaContext> = {}): FormulaValue {
  const result = evaluateFormulaText(text, context(overrides))
  if (!result.ok)
    throw new Error(`expected a value, got ${result.error.label}: ${result.error.message}`)
  return result.value
}

function errorOf(text: string, overrides: Partial<FormulaContext> = {}): string {
  const result = evaluateFormulaText(text, context(overrides))
  if (result.ok) throw new Error(`expected an error, got ${String(result.value)}`)
  return result.error.label
}

function listOf(text: string, overrides: Partial<FormulaContext> = {}): FormulaValue[] {
  const value = valueOf(text, overrides)
  if (!value || typeof value !== 'object' || !('items' in value)) {
    throw new Error(`expected a list, got ${String(value)}`)
  }
  return value.items
}

describe('formula lexer', () => {
  it('normalises Arabic-Indic and Eastern Arabic digits', () => {
    expect(normalizeDigits('١٢٣')).toBe('123')
    expect(normalizeDigits('۴۵۶')).toBe('456')
    expect(normalizeDigits('١٫٥')).toBe('1.5')
  })

  it('reads numbers, strings, comments and operators', () => {
    const parsed = parseFormula('1.5 + 2 // trailing note\n * 3')
    expect(parsed.ok).toBe(true)
  })

  it('treats curly quotes like straight quotes', () => {
    expect(valueOf('prop(“Amount”) * 2')).toBe(25)
    expect(valueOf('concat(“a”, ‘b’)')).toBe('ab')
  })

  it('rejects a single equals sign with a helpful message', () => {
    const parsed = parseFormula('prop("Amount") = 3')
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error.code).toBe('parse_error')
    expect(parsed.error.message).toContain('==')
    expect(parsed.error.line).toBe(1)
  })

  it('reports an unterminated string at its opening quote', () => {
    const parsed = parseFormula('"abc')
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error.column).toBe(1)
    expect(parsed.error.message).toContain('Unterminated string')
  })
})

describe('formula parser', () => {
  it('applies arithmetic precedence', () => {
    expect(valueOf('1 + 2 * 3')).toBe(7)
    expect(valueOf('(1 + 2) * 3')).toBe(9)
    expect(valueOf('10 - 2 - 3')).toBe(5)
    expect(valueOf('2 ^ 3 ^ 2')).toBe(512)
    expect(valueOf('-2 ^ 2')).toBe(-4)
    expect(valueOf('7 % 4')).toBe(3)
  })

  it('parses comparisons and logic', () => {
    expect(valueOf('2 > 1')).toBe(true)
    expect(valueOf('2 >= 3')).toBe(false)
    expect(valueOf('"a" == "a"')).toBe(true)
    expect(valueOf('"a" != "b"')).toBe(true)
    expect(valueOf('true and false')).toBe(false)
    expect(valueOf('false or true')).toBe(true)
    expect(valueOf('not false')).toBe(true)
  })

  it('returns positioned errors instead of throwing', () => {
    const parsed = parseFormula('1 +')
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error.line).toBe(1)
    expect(parsed.error.column).toBe(4)
    expect(parsed.error.label).toBe('#PARSE')
  })

  it('reports the line of a multi-line error', () => {
    const parsed = parseFormula('1 +\n* 2')
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.error.line).toBe(2)
  })

  it('refuses an empty formula', () => {
    const parsed = parseFormula('   ')
    expect(parsed.ok).toBe(false)
  })

  it('collects distinct property references in first-use order', () => {
    const parsed = parseFormula('prop("Amount") + prop("amount") + prop("Notes")')
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.formula.references).toEqual(['Amount', 'Notes'])
  })

  it('infers the result type where it is knowable', () => {
    const parsed = parseFormula('prop("Amount") * 2')
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const types = new Map<string, 'number'>([['amount', 'number']])
    expect(inferType(parsed.formula.ast, types)).toBe('number')
    const text = parseFormula('prop("Notes") + "!"')
    expect(text.ok).toBe(true)
    if (!text.ok) return
    expect(inferType(text.formula.ast, new Map([['notes', 'text']]))).toBe('text')
  })

  it('accepts Arabic-Indic digit literals', () => {
    expect(valueOf('١٢ + 3')).toBe(15)
    expect(valueOf('sum(١, ٢, ٣)')).toBe(6)
  })
})

describe('property reads', () => {
  it('reads every supported property type', () => {
    expect(valueOf('prop("Title")')).toBe('Invoice')
    expect(valueOf('prop("Amount")')).toBe(12.5)
    expect(valueOf('prop("Notes")')).toBe('hello')
    expect(valueOf('prop("Status")')).toBe('Done')
    expect(listOf('prop("Tags")')).toEqual(['Done', 'Doing'])
    expect(valueOf('prop("Paid")')).toBe(true)
    const due = valueOf('prop("Due")')
    expect(due && typeof due === 'object' && 'start' in due ? due.start : null).toBe('2026-03-15')
  })

  it('reads creation time as a timed date', () => {
    const created = valueOf('prop("Created")')
    expect(
      created && typeof created === 'object' && 'start' in created ? created.start : null,
    ).toBe('2026-01-02T03:04:05.000Z')
  })

  it('matches names case-insensitively and by id', () => {
    expect(valueOf('prop("amount")')).toBe(12.5)
    expect(valueOf('prop("p-amount")')).toBe(12.5)
  })

  it('returns #REF for an unknown property', () => {
    expect(errorOf('prop("Missing")')).toBe('#REF')
  })

  it('returns an empty value for an empty cell', () => {
    expect(valueOf('prop("Notes")', { row: { ...row, values: {} } })).toBeNull()
  })

  it('refuses to read a formula that has not been computed', () => {
    const withFormula: FormulaPropertyLike[] = [
      ...properties,
      { id: 'p-total', name: 'Total', type: 'formula', config: { formula: '1' } },
    ]
    expect(errorOf('prop("Total") + 1', { properties: withFormula })).toBe('#REF')
    const cached = valueOf('prop("Total") + 1', {
      properties: withFormula,
      formulaValues: { 'p-total': 41 },
    })
    expect(cached).toBe(42)
  })
})

describe('evaluation safety', () => {
  it('returns #DIV/0 for division by zero', () => {
    expect(errorOf('1 / 0')).toBe('#DIV/0')
    expect(errorOf('1 % 0')).toBe('#DIV/0')
  })

  it('returns #NAME for an unknown function', () => {
    expect(errorOf('totallyUnknown(1)')).toBe('#NAME')
  })

  it('returns #NAME for a free identifier', () => {
    expect(errorOf('amount + 1')).toBe('#NAME')
  })

  it('returns #TYPE for a checkbox used as a number', () => {
    expect(errorOf('prop("Paid") * 2')).toBe('#TYPE')
  })

  it('stops at the step budget', () => {
    expect(errorOf('1 + 2 * 3 + 4', { stepBudget: 3 })).toBe('#BUDGET')
  })

  it('stops at the depth limit', () => {
    expect(errorOf('-(-(-(-1)))', { depthLimit: 2 })).toBe('#DEPTH')
  })

  it('reports the position of the failing part', () => {
    const result = evaluateFormulaText('1 + 1/0', context())
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.line).toBe(1)
    expect(result.error.column).toBe(7)
  })
})

describe('text functions', () => {
  it('handles normal, empty and wrong-type input', () => {
    expect(valueOf('concat("a", "b", "c")')).toBe('abc')
    expect(valueOf('concat()')).toBe('')
    expect(valueOf('length("أحمد")')).toBe(4)
    expect(valueOf('length("")')).toBe(0)
    expect(errorOf('length(1)')).toBe('#TYPE')
    expect(valueOf('upper("abc")')).toBe('ABC')
    expect(valueOf('lower("ABC")')).toBe('abc')
    expect(valueOf('trim("  a  ")')).toBe('a')
    expect(valueOf('contains("hello", "ell")')).toBe(true)
    expect(valueOf('contains(prop("Tags"), "Doing")')).toBe(true)
    expect(valueOf('replace("a-b-c", "-", "+")')).toBe('a+b-c')
    expect(valueOf('replaceAll("a-b-c", "-", "+")')).toBe('a+b+c')
    expect(valueOf('slice("abcdef", 1, 3)')).toBe('bc')
    expect(valueOf('slice("abcdef", -2)')).toBe('ef')
    expect(listOf('split("a,b,c", ",")')).toEqual(['a', 'b', 'c'])
    expect(valueOf('join(split("a,b", ","), " / ")')).toBe('a / b')
    expect(valueOf('toNumber("42")')).toBe(42)
    expect(errorOf('toNumber("nope")')).toBe('#TYPE')
    expect(valueOf('test("2026-03", "^\\d{4}-\\d{2}$")')).toBe(true)
    expect(valueOf('format(2.5, 2)')).toBe('2.50')
  })
})

describe('number functions', () => {
  it('handles normal, empty and wrong-type input', () => {
    expect(valueOf('abs(-3)')).toBe(3)
    expect(valueOf('ceil(1.2)')).toBe(2)
    expect(valueOf('floor(1.8)')).toBe(1)
    expect(valueOf('round(2.345, 2)')).toBe(2.35)
    expect(valueOf('sqrt(9)')).toBe(3)
    expect(errorOf('sqrt(-1)')).toBe('#VALUE')
    expect(valueOf('pow(2, 10)')).toBe(1024)
    expect(valueOf('min(3, 1, 2)')).toBe(1)
    expect(valueOf('max(prop("Amount"), 20)')).toBe(20)
    expect(valueOf('sum(1, 2, 3)')).toBe(6)
    expect(errorOf('sum(prop("Tags"))')).toBe('#TYPE')
    expect(valueOf('mean(2, 4, 6)')).toBe(4)
    expect(valueOf('median(1, 2, 3, 4)')).toBe(2.5)
    expect(valueOf('median(3, 1, 2)')).toBe(2)
    expect(errorOf('sum()')).toBe('#VALUE')
  })
})

describe('logic functions', () => {
  it('short-circuits and returns values', () => {
    expect(valueOf('if(true, "yes", "no")')).toBe('yes')
    expect(valueOf('if(prop("Paid"), 1, 0)')).toBe(1)
    expect(valueOf('ifs(false, 1, true, 2, 3)')).toBe(2)
    expect(valueOf('ifs(false, 1, false, 2)')).toBeNull()
    expect(valueOf('ifs(false, 1, false, 2, 9)')).toBe(9)
    expect(valueOf('empty("")')).toBe(true)
    expect(valueOf('empty(prop("Notes"))')).toBe(false)
    // A missing property is a broken reference, not an empty cell.
    expect(errorOf('empty(prop("Missing"))')).toBe('#REF')
    expect(valueOf('not(true)')).toBe(false)
    expect(valueOf('and(true, true)')).toBe(true)
    expect(valueOf('or(false, false)')).toBe(false)
  })
})

describe('date functions', () => {
  it('uses the injected clock and time zone', () => {
    const today = valueOf('today()')
    expect(today && typeof today === 'object' && 'start' in today ? today.start : null).toBe(
      '2026-11-01',
    )
    expect(valueOf('today()', { timeZone: 'UTC' })).toMatchObject({ start: '2026-10-31' })
    expect(valueOf('now()')).toMatchObject({ start: '2026-10-31T23:30:00.000Z' })
  })

  it('adds and subtracts across month ends', () => {
    expect(valueOf('dateAdd("2026-01-31", 1, "month")')).toMatchObject({ start: '2026-02-28' })
    expect(valueOf('dateAdd(prop("Due"), 1, "month")')).toMatchObject({ start: '2026-04-15' })
    expect(valueOf('dateSubtract("2026-03-01", 1, "day")')).toMatchObject({ start: '2026-02-28' })
    expect(valueOf('dateAdd("2026-12-31", 1, "year")')).toMatchObject({ start: '2027-12-31' })
    expect(errorOf('dateAdd("2026-01-01", 1, "fortnights")')).toBe('#VALUE')
  })

  it('measures whole units between dates', () => {
    expect(valueOf('dateBetween("2026-01-01", "2026-01-31", "days")')).toBe(30)
    expect(valueOf('dateBetween("2026-01-01", "2026-01-08", "weeks")')).toBe(1)
  })

  it('reads parts and weekdays', () => {
    expect(valueOf('year(prop("Due"))')).toBe(2026)
    expect(valueOf('month(prop("Due"))')).toBe(3)
    expect(valueOf('day(prop("Due"))')).toBe(15)
    expect(valueOf('weekday("2026-11-01")')).toBe(0)
  })

  it('starts and ends periods with the configured week start', () => {
    expect(valueOf('startOf("2026-11-04", "week")')).toMatchObject({ start: '2026-11-02' })
    expect(valueOf('startOf("2026-11-04", "week")', { weekStart: 'sunday' })).toMatchObject({
      start: '2026-11-01',
    })
    expect(valueOf('startOf("2026-11-04", "month")')).toMatchObject({ start: '2026-11-01' })
    expect(valueOf('endOf("2026-02-10", "month")')).toMatchObject({ start: '2026-02-28' })
    expect(valueOf('endOf("2026-11-04", "year")')).toMatchObject({ start: '2026-12-31' })
    expect(errorOf('startOf("2026-11-04", "hours")')).toBe('#VALUE')
  })

  it('formats and parses dates', () => {
    expect(valueOf('formatDate(prop("Due"), "YYYY/MM/DD")')).toBe('2026/03/15')
    expect(valueOf('formatDate("2026-03-05", "DD.MM.YYYY")')).toBe('05.03.2026')
    expect(valueOf('parseDate("2026-03-15")')).toMatchObject({
      start: '2026-03-15',
      hasTime: false,
    })
    expect(errorOf('parseDate("not a date")')).toBe('#VALUE')
  })

  it('adds days to a date with the plus operator and subtracts two dates', () => {
    expect(valueOf('prop("Due") + 5')).toMatchObject({ start: '2026-03-20' })
    expect(valueOf('prop("Due") - 1')).toMatchObject({ start: '2026-03-14' })
    expect(valueOf('dateBetween(prop("Due"), "2026-03-20", "days")')).toBe(5)
  })
})

describe('lists and lambdas', () => {
  it('indexes and aggregates', () => {
    expect(valueOf('first(prop("Tags"))')).toBe('Done')
    expect(valueOf('last(prop("Tags"))')).toBe('Doing')
    expect(valueOf('at(prop("Tags"), 1)')).toBe('Doing')
    expect(errorOf('at(prop("Tags"), 5)')).toBe('#VALUE')
    expect(valueOf('length(prop("Tags"))')).toBe(2)
    expect(listOf('unique(split("a,b,a", ","))')).toEqual(['a', 'b'])
    expect(listOf('sort(split("b,c,a", ","))')).toEqual(['a', 'b', 'c'])
    expect(listOf('sort(split("b,c,a", ","), "desc")')).toEqual(['c', 'b', 'a'])
    expect(listOf('flat([[1, 2], [3]])')).toEqual([1, 2, 3])
  })

  it('maps, filters, finds and tests with lambdas', () => {
    expect(listOf('map([1, 2, 3], x => x * 2)')).toEqual([2, 4, 6])
    expect(listOf('[1, 2, 3].filter(x => x > 1)')).toEqual([2, 3])
    expect(valueOf('find([1, 2, 3], x => x > 1)')).toBe(2)
    expect(valueOf('some([1, 2, 3], x => x > 2)')).toBe(true)
    expect(valueOf('every([1, 2, 3], x => x > 0)')).toBe(true)
    expect(listOf('split("a,b", ",").map(x => upper(x))')).toEqual(['A', 'B'])
  })

  it('returns #NAME for an identifier outside a lambda', () => {
    expect(errorOf('[1].map(x => y)')).toBe('#NAME')
  })
})

describe('dependencies and rename', () => {
  const formula = (id: string, name: string, text: string): FormulaPropertyLike => ({
    id,
    name,
    type: 'formula',
    config: { formula: text },
  })

  it('detects a two-property cycle', () => {
    const report = detectCycles([
      formula('a', 'A', 'prop("B") + 1'),
      formula('b', 'B', 'prop("A") + 1'),
      { id: 'n', name: 'Amount', type: 'number' },
    ])
    expect(report.cycles).toHaveLength(1)
    expect([...report.cycles[0]!].sort()).toEqual(['a', 'b'])
  })

  it('detects a self reference', () => {
    const report = detectCycles([formula('a', 'A', 'prop("A") + 1')])
    expect(report.cycles).toEqual([['a']])
  })

  it('accepts an acyclic chain and reports unparsed formulas', () => {
    const report = detectCycles([
      formula('a', 'A', 'prop("B") * 2'),
      formula('b', 'B', 'prop("Amount") + 1'),
      formula('c', 'C', '1 +'),
      { id: 'n', name: 'Amount', type: 'number' },
    ])
    expect(report.cycles).toEqual([])
    expect(report.unparsed.map((entry) => entry.propertyId)).toEqual(['c'])
  })

  it('rewrites references on rename, keeping the formula parseable', () => {
    const rewritten = rewritePropertyReference(
      'prop("Amount") * 2 + prop("amount")',
      'amount',
      'Total',
    )
    expect(rewritten.ok).toBe(true)
    if (!rewritten.ok) return
    expect(rewritten.replaced).toBe(2)
    expect(rewritten.text).toBe('prop("Total") * 2 + prop("Total")')
    expect(parseFormula(rewritten.text).ok).toBe(true)
  })

  it('rewrites curly-quoted references and leaves other text alone', () => {
    const rewritten = rewritePropertyReference('prop(“Amount”) + "Amount"', 'Amount', 'Total')
    expect(rewritten.ok).toBe(true)
    if (!rewritten.ok) return
    expect(rewritten.replaced).toBe(1)
    expect(rewritten.text).toBe('prop("Total") + "Amount"')
  })

  it('reports no replacement when the name is unused', () => {
    const rewritten = rewritePropertyReference('1 + 2', 'Amount', 'Total')
    expect(rewritten).toEqual({ ok: true, text: '1 + 2', replaced: 0 })
  })
})

describe('evaluateFormula with a prebuilt AST', () => {
  it('evaluates a parsed tree directly', () => {
    const parsed = parseFormula('prop("Amount") * 2')
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const result = evaluateFormula(parsed.formula.ast, context())
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value).toBe(25)
    expect(result.type).toBe('number')
  })

  it('exposes references without evaluating', () => {
    const parsed = parseFormula('prop("Amount") + prop("Notes")')
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(referencesOf(parsed.formula.ast)).toEqual(['Amount', 'Notes'])
  })
})

describe('reduce and id', () => {
  it('folds a list with a two-name lambda, with and without a start value', () => {
    // The lambda form is `(acc, x) => ...`: the parser reads the parenthesis, the evaluator binds
    // both names, and each step costs a step against the same budget as any other node.
    expect(valueOf('reduce([1, 2, 3], (acc, x) => acc + x, 0)')).toBe(6)
    expect(valueOf('reduce([1, 2, 3], (acc, x) => acc + x)')).toBe(6)
  })

  it('returns the id of the row the context carries', () => {
    expect(valueOf('id()')).toBe('row-invoice')
  })
})
