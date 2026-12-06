import { describe, expect, it } from 'vitest'
import {
  evaluateFormulaText,
  parseFormula,
  type FormulaContext,
  type FormulaPropertyLike,
  type FormulaRelatedRow,
  type FormulaValue,
} from '../src/databases/formula/index'
import { assertFormulaSaveable } from '../src/databases/formula-bridge'
import type { DatabaseProperty } from '../src/databases/types'

/**
 * The function gap: FN-004, FN-010, FN-013, FN-014, FN-017, FN-018, FN-020,
 * FN-022, FN-041, FN-044, FN-056, FN-057, FN-058, FN-065 to FN-071, FN-077 to
 * FN-090. Each case is written so deleting the function from the registry (or
 * its evaluator branch) turns the assertion into a name or type error.
 */

const properties: FormulaPropertyLike[] = [
  { id: 'p-title', name: 'Title', type: 'title' },
  { id: 'p-amount', name: 'Amount', type: 'number' },
  { id: 'p-notes', name: 'Notes', type: 'text' },
  { id: 'p-due', name: 'Due', type: 'date' },
  { id: 'p-tags', name: 'Tags', type: 'multi_select' },
  { id: 'p-course', name: 'Course', type: 'relation' },
]

const row = {
  id: 'row-1',
  title: 'Invoice',
  values: {
    'p-amount': 12.5,
    'p-notes': 'hello',
    'p-due': { start: '2026-03-15', hasTime: false },
    'p-tags': ['a', 'b'],
    'p-course': ['course-1', 'course-2'],
  },
  createdAt: Date.parse('2026-01-02T03:04:05Z'),
  updatedAt: Date.parse('2026-01-05T06:07:08Z'),
}

const related: FormulaRelatedRow[] = [
  { id: 'course-1', title: 'Math', value: (name) => (name === 'Score' ? 90 : null) },
  { id: 'course-2', title: 'Art', value: (name) => (name === 'Score' ? 70 : null) },
]

function context(overrides: Partial<FormulaContext> = {}): FormulaContext {
  return {
    row,
    properties,
    // 2026-10-31 23:30 UTC is 2026-11-01 01:30 in Cairo.
    now: Date.parse('2026-10-31T23:30:00Z'),
    timeZone: 'Africa/Cairo',
    weekStart: 'monday',
    locale: 'en',
    relations: (name) => (name.trim().toLowerCase() === 'course' ? related : []),
    ...overrides,
  }
}

function valueOf(text: string, overrides: Partial<FormulaContext> = {}): FormulaValue {
  const result = evaluateFormulaText(text, context(overrides))
  if (!result.ok)
    throw new Error(`expected a value, got ${result.error.label}: ${result.error.message}`)
  return result.value
}

function textOf(text: string, overrides: Partial<FormulaContext> = {}): string {
  const value = valueOf(text, overrides)
  if (typeof value !== 'string') throw new Error(`expected text, got ${String(value)}`)
  return value
}

function numberOf(text: string, overrides: Partial<FormulaContext> = {}): number {
  const value = valueOf(text, overrides)
  if (typeof value !== 'number') throw new Error(`expected a number, got ${String(value)}`)
  return value
}

function itemsOf(text: string, overrides: Partial<FormulaContext> = {}): FormulaValue[] {
  const value = valueOf(text, overrides)
  if (!value || typeof value !== 'object' || !('items' in value)) {
    throw new Error(`expected a list, got ${String(value)}`)
  }
  return value.items
}

function errorOf(
  text: string,
  overrides: Partial<FormulaContext> = {},
): { label: string; message: string } {
  const result = evaluateFormulaText(text, context(overrides))
  if (result.ok) throw new Error(`expected an error, got ${String(result.value)}`)
  return { label: result.error.label, message: result.error.message }
}

describe('lambda syntax', () => {
  it('accepts one parameter and a parenthesised pair', () => {
    expect(itemsOf('map([1, 2], x => x * 2)')).toEqual([2, 4])
    expect(numberOf('reduce([1, 2, 3], (acc, x) => acc + x, 0)')).toBe(6)
  })

  it('lets an inner lambda shadow an outer parameter of the same name', () => {
    const nested = itemsOf('map([1, 2], x => map([10], x => x + 1))')
    expect(nested.map((item) => (item as { items: FormulaValue[] }).items)).toEqual([[11], [11]])
    expect(numberOf('reduce([1, 2], (acc, x) => reduce([5], (acc, y) => acc + y, acc), 0)')).toBe(
      10,
    )
  })

  it('restores the outer binding after the lambda body', () => {
    expect(numberOf('map([1], x => x).length() + map([2], x => x).length()')).toBe(2)
  })

  it('names a malformed lambda instead of failing on a stray token', () => {
    const empty = errorOf('map([1], () => 1)')
    expect(empty.message.toLowerCase()).toContain('lambda')
    const duplicate = errorOf('reduce([1], (a, a) => a, 0)')
    expect(duplicate.message.toLowerCase()).toContain('lambda')
    const bodyless = errorOf('map([1], x => )')
    expect(bodyless.message.toLowerCase()).toContain('lambda')
    const topLevel = errorOf('x => x + 1')
    expect(topLevel.message.toLowerCase()).toContain('lambda')
  })

  it('rejects a lambda where a value belongs', () => {
    expect(errorOf('1 + (x => x)').label).toBe('#PARSE')
    expect(parseFormula('map([1], 1)').ok).toBe(true)
    expect(errorOf('map([1], 1)').label).toBe('#TYPE')
  })
})

describe('text functions', () => {
  it('graphemes counts user-perceived characters', () => {
    expect(numberOf('graphemes("hello")')).toBe(5)
    expect(numberOf('graphemes("a\u0301")')).toBe(1)
    expect(numberOf('graphemes("\u{1F44D}\u{1F3FD}")')).toBe(1)
    // mim + shadda + fatha is one grapheme, not three code points.
    expect(numberOf('graphemes("\u0645\u0651\u064E")')).toBe(1)
    expect(numberOf('graphemes("")')).toBe(0)
  })

  it('normalizeAr folds Arabic variants, strips marks and maps digits', () => {
    expect(textOf('normalizeAr("\u0623\u062D\u0645\u062F")')).toBe('\u0627\u062D\u0645\u062F')
    expect(textOf('normalizeAr("\u0645\u0635\u0637\u0641\u0649")')).toBe(
      '\u0645\u0635\u0637\u0641\u064A',
    )
    expect(textOf('normalizeAr("\u0645\u062F\u0631\u0633\u0629")')).toBe(
      '\u0645\u062F\u0631\u0633\u0647',
    )
    expect(textOf('normalizeAr("\u0645\u064E\u0631\u0652\u062D\u064E\u0628\u064B\u0627")')).toBe(
      '\u0645\u0631\u062D\u0628\u0627',
    )
    expect(textOf('normalizeAr("\u0661\u0662\u0663")')).toBe('123')
    const once = textOf('normalizeAr("\u0623\u064E\u062D\u0645\u062F \u0661")')
    expect(textOf(`normalizeAr("${once}")`)).toBe(once)
  })

  it('slug lowercases, hyphenates and keeps Arabic letters', () => {
    expect(textOf('slug("Hello World")')).toBe('hello-world')
    // Main deliberately shares heading-anchor slugs, which preserve accented letters.
    expect(textOf('slug("  Cr\u00e8me Br\u00fbl\u00e9e  ")')).toBe('crème-brûlée')
    expect(
      textOf('slug("\u0645\u0631\u062d\u0628\u0627 \u0628\u0627\u0644\u0639\u0627\u0644\u0645")'),
    ).toBe('\u0645\u0631\u062d\u0628\u0627-\u0628\u0627\u0644\u0639\u0627\u0644\u0645')
  })

  it('startsWith and endsWith are case sensitive and true for an empty needle', () => {
    expect(valueOf('startsWith("Hello", "He")')).toBe(true)
    expect(valueOf('startsWith("Hello", "he")')).toBe(false)
    expect(valueOf('startsWith("Hello", "")')).toBe(true)
    expect(valueOf('endsWith("report.pdf", ".pdf")')).toBe(true)
    expect(valueOf('endsWith("report.pdf", ".PDF")')).toBe(false)
    expect(valueOf('endsWith("report.pdf", "")')).toBe(true)
  })

  it('repeat caps the count and the result as errors, never truncation', () => {
    expect(textOf('repeat("ab", 3)')).toBe('ababab')
    expect(textOf('repeat("ab", 0)')).toBe('')
    expect(errorOf('repeat("ab", 1001)').label).toBe('#VALUE')
    expect(errorOf('repeat("ab", -1)').label).toBe('#VALUE')
    expect(errorOf(`repeat("${'a'.repeat(200)}", 1000)`).label).toBe('#VALUE')
  })

  it('padStart pads to a length and refuses an empty pad', () => {
    expect(textOf('padStart("7", 3, "0")')).toBe('007')
    expect(textOf('padStart("abc", 2, "0")')).toBe('abc')
    expect(textOf('padStart("ab", 5, "xy")')).toBe('xyxab')
    expect(errorOf('padStart("7", 3, "")').label).toBe('#VALUE')
  })

  it('regexReplace replaces matches and supports capture groups', () => {
    expect(textOf('regexReplace("a1b2", "[0-9]", "#")')).toBe('a#b#')
    expect(textOf('regexReplace("ahmed@example", "(\\\\w+)@(\\\\w+)", "$2@$1")')).toBe(
      'example@ahmed',
    )
  })

  it('regexReplace rejects patterns that would need backtracking', () => {
    expect(errorOf(`regexReplace("a", "${'a'.repeat(501)}", "b")`).label).toBe('#VALUE')
    expect(errorOf('regexReplace("aa", "(a)\\\\1", "b")').message.toLowerCase()).toContain(
      'backtrack',
    )
    expect(errorOf('regexReplace("ab", "(?<=a)b", "c")').message.toLowerCase()).toContain(
      'backtrack',
    )
    expect(errorOf('regexReplace("aaa", "(a+)+", "b")').message.toLowerCase()).toContain(
      'backtrack',
    )
  })

  it('arity errors name the function', () => {
    const error = errorOf('graphemes()')
    expect(error.label).toBe('#VALUE')
    expect(error.message).toContain('graphemes')
  })
})

describe('number and date functions', () => {
  it('random draws inside [0, 1)', () => {
    const value = numberOf('random()')
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThan(1)
  })

  it('date builds a real day and refuses a rollover', () => {
    const built = valueOf('date(2026, 3, 15)')
    expect(built).toEqual({ kind: 'date', start: '2026-03-15', hasTime: false })
    expect(errorOf('date(2026, 2, 30)').message).toContain('not a real date')
    expect(errorOf('date(2026, 13, 1)').label).toBe('#VALUE')
    expect(errorOf('date(2026, 4, 31)').label).toBe('#VALUE')
  })

  it('timestamp reads epoch milliseconds', () => {
    expect(numberOf('timestamp(date(2026, 3, 15))')).toBe(Date.parse('2026-03-15T00:00:00Z'))
  })

  it('daysUntil counts whole calendar days from today in the zone', () => {
    // Today is 2026-11-01 in Cairo.
    expect(numberOf('daysUntil(date(2026, 11, 10))')).toBe(9)
    expect(numberOf('daysUntil(date(2026, 10, 31))')).toBe(-1)
    expect(numberOf('daysUntil(date(2026, 11, 1))')).toBe(0)
  })

  it('hijri reads the Umm al-Qura calendar and refuses a year outside the table', () => {
    expect(itemsOf('hijri(date(2026, 12, 5))')).toEqual([1448, 6, 25, 'Jumada II'])
    const outside = errorOf('hijri(date(1800, 1, 1))')
    expect(outside.label).toBe('#VALUE')
    expect(outside.message).toContain('Umm al-Qura')
  })
})

describe('logic and list functions', () => {
  it('coalesce returns the first non-empty argument', () => {
    expect(valueOf('coalesce(null, "", "x", "y")')).toBe('x')
    expect(valueOf('coalesce(null, "")')).toBe(null)
    expect(valueOf('coalesce([], [1])')).toEqual({ kind: 'list', items: [1] })
  })

  it('count counts items', () => {
    expect(numberOf('count([1, 2, 3])')).toBe(3)
    expect(numberOf('count([])')).toBe(0)
  })

  it('countIf counts matches', () => {
    expect(numberOf('countIf([1, 2, 3], x => x > 1)')).toBe(2)
    expect(numberOf('countIf([], x => x > 1)')).toBe(0)
  })

  it('reduce folds with the step budget in force', () => {
    expect(numberOf('reduce([1, 2, 3], (acc, x) => acc + x, 10)')).toBe(16)
    expect(textOf('reduce(["a", "b"], (acc, x) => acc + x, "")')).toBe('ab')
    const expensive = errorOf('reduce([1, 2, 3], (acc, x) => acc + x, 0)', { stepBudget: 12 })
    expect(expensive.label).toBe('#BUDGET')
  })

  it('sort takes a key lambda and is stable', () => {
    expect(itemsOf('sort(["ccc", "a", "bb"], x => length(x))')).toEqual(['a', 'bb', 'ccc'])
    expect(
      itemsOf('sort([[2, "b"], [1, "a"]], x => at(x, 0))').map(
        (item) => (item as { items: FormulaValue[] }).items,
      ),
    ).toEqual([
      [1, 'a'],
      [2, 'b'],
    ])
    // Equal keys keep their input order.
    expect(itemsOf('sort(["b1", "a1", "c2"], x => length(x))')).toEqual(['b1', 'a1', 'c2'])
    // The direction form still goes through the registry.
    expect(itemsOf('sort([3, 1, 2], "desc")')).toEqual([3, 2, 1])
  })
})

describe('row and database functions', () => {
  it('id, created and edited read the row', () => {
    expect(textOf('id()')).toBe('row-1')
    expect(valueOf('created()')).toEqual({
      kind: 'date',
      start: new Date(row.createdAt).toISOString(),
      hasTime: true,
    })
    expect(valueOf('edited()')).toEqual({
      kind: 'date',
      start: new Date(row.updatedAt).toISOString(),
      hasTime: true,
    })
  })

  it('rel lists related rows, lookup reads a property from each', () => {
    expect(itemsOf('rel("Course")')).toEqual(['course-1', 'course-2'])
    expect(itemsOf('lookup("Course", "Score")')).toEqual([90, 70])
    expect(itemsOf('rel("Missing")')).toEqual([])
  })

  it('rollup aggregates a related property', () => {
    expect(numberOf('rollup("Course", "Score", "sum")')).toBe(160)
    expect(numberOf('rollup("Course", "Score", "mean")')).toBe(80)
    expect(numberOf('rollup("Course", "Score", "count")')).toBe(2)
    expect(numberOf('rollup("Course", "Score", "max")')).toBe(90)
    expect(numberOf('rollup("Course", "Score", "min")')).toBe(70)
    expect(errorOf('rollup("Course", "Score", "median")').label).toBe('#VALUE')
  })

  it('a relation with no resolver resolves to nothing rather than failing', () => {
    expect(itemsOf('rel("Course")', { relations: undefined })).toEqual([])
  })

  it('link returns the page and url accepts only http, https and mailto', () => {
    expect(textOf('link("Course notes")')).toBe('Course notes')
    expect(textOf('url("https://example.com/a")')).toBe('https://example.com/a')
    expect(textOf('url("mailto:ahmed@example.com")')).toBe('mailto:ahmed@example.com')
    expect(errorOf('url("javascript:alert(1)")').label).toBe('#VALUE')
    expect(errorOf('url("example.com")').label).toBe('#VALUE')
  })

  it('style accepts theme tokens only', () => {
    expect(textOf('style("Done", "green", "bold")')).toBe('Done')
    expect(textOf('style("Done")')).toBe('Done')
    expect(errorOf('style("Done", "#00ff00")').message).toContain('theme token')
    expect(errorOf('style("Done", "green", "heavy")').label).toBe('#VALUE')
  })

  it('bar clamps to the maximum and renders empty at max 0', () => {
    expect(textOf('bar(5, 10)')).toBe(
      '\u2588\u2588\u2588\u2588\u2588\u2591\u2591\u2591\u2591\u2591',
    )
    expect(textOf('bar(15, 10)')).toBe('\u2588'.repeat(10))
    expect(textOf('bar(-5, 10)')).toBe('\u2591'.repeat(10))
    expect(textOf('bar(1, 0)')).toBe('')
  })
})

describe('save-time pattern check', () => {
  const property = (formula: string): DatabaseProperty => ({
    id: 'p-clean',
    name: 'Clean',
    type: 'formula',
    position: 'a',
    deletedAt: null,
    config: { formula },
  })

  it('refuses a stored pattern that would need backtracking', () => {
    expect(() =>
      assertFormulaSaveable([property('regexReplace(prop("Notes"), "(a+)+", "b")')]),
    ).toThrow(/backtracking/)
    expect(() =>
      assertFormulaSaveable([property('regexReplace(prop("Notes"), "[0-9]", "#")')]),
    ).not.toThrow()
  })
})
