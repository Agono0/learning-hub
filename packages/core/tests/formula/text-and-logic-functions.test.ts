import { describe, expect, it } from 'vitest'
import {
  evaluateFormulaText,
  type FormulaContext,
  type FormulaValue,
} from '../../src/databases/formula/index'

// Golden tests for the text, logic, number and date functions added for spec 03.06
// (FN-004, 010, 013, 014, 017, 018, 020, 022, 041, 056, 057, 060, 061, 062, 065).
// Each expectation is an edge case the spec states, not an implementation detail.

function context(now = Date.parse('2026-10-31T23:30:00Z')): FormulaContext {
  return {
    row: { id: 'row-1', title: 'Row', values: {}, createdAt: now, updatedAt: now },
    properties: [],
    now,
    timeZone: 'Africa/Cairo',
    weekStart: 'monday',
  }
}

function valueOf(text: string, ctx = context()): FormulaValue {
  const result = evaluateFormulaText(text, ctx)
  if (!result.ok) throw new Error(`${text}: ${result.error.code} ${result.error.message}`)
  return result.value
}

function errorOf(text: string): string {
  const result = evaluateFormulaText(text, context())
  if (result.ok) throw new Error(`${text} was expected to fail`)
  return result.error.code
}

describe('graphemes (FN-004)', () => {
  it('counts an Arabic letter and its marks as one character', () => {
    // ب + fatha + shadda
    expect(valueOf('graphemes("بَّ")')).toBe(1)
  })

  it('counts a family emoji as one character', () => {
    expect(valueOf('graphemes("👨‍👩‍👧")')).toBe(1)
  })

  it('counts plain text by character', () => {
    expect(valueOf('graphemes("hello")')).toBe(5)
    expect(valueOf('graphemes("")')).toBe(0)
  })
})

describe('regexReplace (FN-010)', () => {
  it('replaces every match and expands $1 groups', () => {
    expect(valueOf('regexReplace("a1 b2", "(\\\\w)(\\\\d)", "$2$1")')).toBe('1a 2b')
  })

  it('refuses a pattern over 500 characters', () => {
    const long = 'a'.repeat(501)
    expect(errorOf(`regexReplace("x", "${long}", "y")`)).toBe('value_error')
  })

  it('refuses a pattern that does not compile', () => {
    expect(errorOf('regexReplace("x", "(", "y")')).toBe('value_error')
  })
})

describe('startsWith and endsWith (FN-013, FN-014)', () => {
  it('is case-sensitive and true for an empty affix', () => {
    expect(valueOf('startsWith("Report", "Rep")')).toBe(true)
    expect(valueOf('startsWith("Report", "rep")')).toBe(false)
    expect(valueOf('startsWith("Report", "")')).toBe(true)
    expect(valueOf('endsWith("Report", "ort")')).toBe(true)
    expect(valueOf('endsWith("Report", "")')).toBe(true)
  })
})

describe('repeat (FN-017)', () => {
  it('repeats, and repeats zero times to an empty string', () => {
    expect(valueOf('repeat("ab", 3)')).toBe('ababab')
    expect(valueOf('repeat("ab", 0)')).toBe('')
  })

  it('refuses more than 1000 repetitions', () => {
    expect(errorOf('repeat("a", 1001)')).toBe('value_error')
  })

  it('refuses a result over 100,000 characters rather than truncating', () => {
    expect(errorOf(`repeat("${'a'.repeat(200)}", 1000)`)).toBe('value_error')
  })
})

describe('padStart (FN-018)', () => {
  it('left-pads to the requested width', () => {
    expect(valueOf('padStart("7", 3, "0")')).toBe('007')
  })

  it('refuses an empty pad', () => {
    expect(errorOf('padStart("7", 3, "")')).toBe('value_error')
  })
})

describe('normalizeAr (FN-020)', () => {
  it('unifies alef forms, ya and ta marbuta, and maps digits', () => {
    expect(valueOf('normalizeAr("أحمد")')).toBe(valueOf('normalizeAr("احمد")'))
    expect(valueOf('normalizeAr("مصطفى")')).toBe(valueOf('normalizeAr("مصطفي")'))
    expect(valueOf('normalizeAr("مدرسة")')).toBe(valueOf('normalizeAr("مدرسه")'))
    expect(valueOf('normalizeAr("٢٠٢٦")')).toBe('2026')
  })

  it('strips tashkeel and tatweel', () => {
    expect(valueOf('normalizeAr("كـتـاب")')).toBe('كتاب')
    expect(valueOf('normalizeAr("كِتَاب")')).toBe('كتاب')
  })

  it('is idempotent', () => {
    const once = valueOf('normalizeAr("أَحْمَد ٢٠٢٦")')
    const twice = valueOf(`normalizeAr(${JSON.stringify(once)})`)
    expect(twice).toBe(once)
  })
})

describe('slug (FN-022)', () => {
  it('lowercases, hyphenates and keeps Arabic letters', () => {
    expect(valueOf('slug("Hello World")')).toBe('hello-world')
    expect(valueOf('slug("مرحبا بالعالم")')).toBe('مرحبا-بالعالم')
  })
})

describe('ifs (FN-060)', () => {
  it('takes the first true condition', () => {
    expect(valueOf('ifs(false, "a", true, "b", true, "c")')).toBe('b')
  })

  it('returns the trailing else when nothing matches', () => {
    expect(valueOf('ifs(false, "a", false, "b", "else")')).toBe('else')
  })

  it('returns null when nothing matches and there is no else', () => {
    expect(valueOf('ifs(false, "a", false, "b")')).toBeNull()
  })
})

describe('and, or, coalesce (FN-061, FN-062, FN-065)', () => {
  it('and is true only when every argument is true', () => {
    expect(valueOf('and(true, true)')).toBe(true)
    expect(valueOf('and(true, false)')).toBe(false)
  })

  it('or is true when any argument is true', () => {
    expect(valueOf('or(false, true)')).toBe(true)
    expect(valueOf('or(false, false)')).toBe(false)
  })

  it('coalesce takes the first non-empty argument', () => {
    expect(valueOf('coalesce("", "second")')).toBe('second')
    expect(valueOf('coalesce(null, "x")')).toBe('x')
  })
})

describe('random (FN-041)', () => {
  it('is in [0,1)', () => {
    for (let i = 0; i < 20; i += 1) {
      const value = valueOf('random()')
      expect(typeof value).toBe('number')
      expect(value as number).toBeGreaterThanOrEqual(0)
      expect(value as number).toBeLessThan(1)
    }
  })
})

describe('timestamp and daysUntil (FN-056, FN-057)', () => {
  it('timestamp is milliseconds since the epoch', () => {
    expect(valueOf('timestamp(parseDate("2026-01-01"))')).toBe(Date.parse('2026-01-01'))
  })

  it('daysUntil is zero for today and positive for a later day', () => {
    // The clock in context() is 2026-10-31T23:30Z, which is 2026-11-01 in Africa/Cairo.
    expect(valueOf('daysUntil(today())')).toBe(0)
    expect(valueOf('daysUntil(dateAdd(today(), 3, "days"))')).toBe(3)
    expect(valueOf('daysUntil(dateAdd(today(), -2, "days"))')).toBe(-2)
  })
})

describe('created and edited (FN-082, FN-083)', () => {
  it('read the row timestamps, not the clock', () => {
    const created = Date.parse('2026-03-01T09:15:00Z')
    const edited = Date.parse('2026-09-20T18:00:00Z')
    const ctx = context()
    ctx.row = { ...ctx.row, createdAt: created, updatedAt: edited }
    expect(valueOf('created()', ctx)).toEqual({
      kind: 'date',
      start: new Date(created).toISOString(),
      hasTime: true,
    })
    expect(valueOf('edited()', ctx)).toEqual({
      kind: 'date',
      start: new Date(edited).toISOString(),
      hasTime: true,
    })
  })

  it('is stable across calls and reads the row, not the clock', () => {
    const ctx = context()
    ctx.row = { ...ctx.row, createdAt: Date.parse('2025-01-02T03:04:05Z') }
    expect(valueOf('created()', ctx)).toEqual(valueOf('created()', ctx))
    expect(valueOf('created()', ctx)).not.toEqual(valueOf('now()', ctx))
  })
})

describe('date (FN-044)', () => {
  it('builds a date from parts', () => {
    expect(valueOf('date(2026, 2, 28)')).toEqual({
      kind: 'date',
      start: '2026-02-28',
      hasTime: false,
    })
    expect(valueOf('date(2024, 2, 29)')).toEqual({
      kind: 'date',
      start: '2024-02-29',
      hasTime: false,
    })
  })

  it('rejects an impossible day instead of rolling it over', () => {
    expect(errorOf('date(2026, 2, 30)')).toBe('value_error')
    expect(errorOf('date(2026, 13, 1)')).toBe('value_error')
  })
})

describe('list lambdas (FN-066 to FN-070, FN-078)', () => {
  it('map, filter, find, some and every run the lambda per item', () => {
    expect(valueOf('map([1, 2, 3], x => x * 2)')).toEqual({
      kind: 'list',
      items: [2, 4, 6],
    })
    expect(valueOf('filter([1, 2, 3, 4], x => x > 2)')).toEqual({ kind: 'list', items: [3, 4] })
    expect(valueOf('find([1, 2, 3], x => x > 1)')).toBe(2)
    expect(valueOf('find([1, 2, 3], x => x > 9)')).toBeNull()
    expect(valueOf('some([1, 2, 3], x => x > 2)')).toBe(true)
    expect(valueOf('every([1, 2, 3], x => x > 0)')).toBe(true)
    expect(valueOf('every([1, 2, 3], x => x > 1)')).toBe(false)
  })

  it('works as a method on a list value too', () => {
    expect(valueOf('[1, 2, 3].map(x => x + 1)')).toEqual({ kind: 'list', items: [2, 3, 4] })
  })

  it('count counts items and countIf counts the matches', () => {
    expect(valueOf('count([1, 2, 3])')).toBe(3)
    expect(valueOf('count([])')).toBe(0)
    expect(valueOf('count("one")')).toBe(1)
    expect(valueOf('countIf([1, 2, 3, 4], x => x > 2)')).toBe(2)
    expect(valueOf('countIf([1, 2], x => x > 9)')).toBe(0)
  })

  it('refuses a non-lambda second argument', () => {
    expect(errorOf('map([1, 2], 3)')).toBe('type_error')
  })
})
