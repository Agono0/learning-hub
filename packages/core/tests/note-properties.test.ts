import { describe, expect, it } from 'vitest'
import {
  coercePropertyValue,
  cleanPropertyName,
  describeProperties,
  effectiveType,
  formatPropertyValue,
  inferPropertyType,
  isDateTimeValue,
  isPropertyType,
  isSystemProperty,
  matchPropertyClause,
  matchPropertyClauses,
  parseListInput,
  parseNumberInput,
  parsePropertyClause,
  propertyKey,
  propertyUsage,
  removeProperty,
  renameProperty,
  setProperty,
  valueFitsType,
  MAX_LIST_ITEMS,
  MAX_PROPERTIES_PER_NOTE,
  MAX_PROPERTY_NAME,
  PROPERTY_TYPES,
} from '../src/note-system/properties'

describe('names', () => {
  it('cleans spaces and refuses bad names', () => {
    expect(cleanPropertyName('  Due   date ')).toEqual({ ok: true, value: 'Due date' })
    expect(cleanPropertyName('   ')).toEqual({ ok: false, problem: 'name_empty' })
    expect(cleanPropertyName('x'.repeat(MAX_PROPERTY_NAME + 1))).toEqual({
      ok: false,
      problem: 'name_long',
    })
    expect(cleanPropertyName('a:b')).toEqual({ ok: false, problem: 'name_chars' })
    expect(cleanPropertyName('a]b')).toEqual({ ok: false, problem: 'name_chars' })
    expect(cleanPropertyName('a\nb')).toEqual({ ok: false, problem: 'name_chars' })
    expect(cleanPropertyName('daily')).toEqual({ ok: false, problem: 'name_system' })
    expect(isSystemProperty('periodKey')).toBe(true)
  })
  it('folds case and Unicode composition', () => {
    expect(propertyKey(' Status ')).toBe('status')
    expect(propertyKey('Caf\u0065\u0301')).toBe(propertyKey('caf\u00e9'))
  })
  it('knows every type', () => {
    for (const t of PROPERTY_TYPES) expect(isPropertyType(t)).toBe(true)
    expect(isPropertyType('select')).toBe(false)
    expect(isPropertyType(3)).toBe(false)
  })
})

describe('input parsing', () => {
  it('parses numbers typed in several scripts', () => {
    expect(parseNumberInput('42')).toBe(42)
    expect(parseNumberInput(' -3.5 ')).toBe(-3.5)
    expect(parseNumberInput('1e3')).toBe(1000)
    expect(parseNumberInput('٣٫٥')).toBe(3.5)
    expect(parseNumberInput('۱۲')).toBe(12)
    expect(parseNumberInput('2,5')).toBe(2.5)
    expect(parseNumberInput('1_000')).toBe(1000)
    expect(parseNumberInput('abc')).toBeNull()
    expect(parseNumberInput('')).toBeNull()
    expect(parseNumberInput('1e999')).toBeNull()
  })
  it('splits lists and drops repeats', () => {
    expect(parseListInput('a, b,,a\nc، d')).toEqual(['a', 'b', 'c', 'd'])
    expect(parseListInput('')).toEqual([])
  })
  it('checks date and time values', () => {
    expect(isDateTimeValue('2026-11-30T09:05')).toBe(true)
    expect(isDateTimeValue('2026-11-30T24:00')).toBe(false)
    expect(isDateTimeValue('2026-02-30T10:00')).toBe(false)
    expect(isDateTimeValue('2026-11-30')).toBe(false)
    expect(isDateTimeValue(5)).toBe(false)
  })
})

describe('coercion', () => {
  it('text', () => {
    expect(coercePropertyValue('text', 'hi')).toEqual({ ok: true, value: 'hi' })
    expect(coercePropertyValue('text', null)).toEqual({ ok: true, value: '' })
    expect(coercePropertyValue('text', 5)).toEqual({ ok: true, value: '5' })
    expect(coercePropertyValue('text', 'x'.repeat(10_001))).toEqual({
      ok: false,
      problem: 'too_long',
    })
  })
  it('number', () => {
    expect(coercePropertyValue('number', '12')).toEqual({ ok: true, value: 12 })
    expect(coercePropertyValue('number', 3)).toEqual({ ok: true, value: 3 })
    expect(coercePropertyValue('number', NaN)).toEqual({ ok: false, problem: 'bad_number' })
    expect(coercePropertyValue('number', 'x')).toEqual({ ok: false, problem: 'bad_number' })
    expect(coercePropertyValue('number', true)).toEqual({ ok: false, problem: 'bad_number' })
  })
  it('checkbox', () => {
    expect(coercePropertyValue('checkbox', 'Yes')).toEqual({ ok: true, value: true })
    expect(coercePropertyValue('checkbox', '0')).toEqual({ ok: true, value: false })
    expect(coercePropertyValue('checkbox', '')).toEqual({ ok: true, value: false })
    expect(coercePropertyValue('checkbox', true)).toEqual({ ok: true, value: true })
    expect(coercePropertyValue('checkbox', 'maybe')).toEqual({ ok: false, problem: 'bad_checkbox' })
    expect(coercePropertyValue('checkbox', 2)).toEqual({ ok: false, problem: 'bad_checkbox' })
  })
  it('date and datetime', () => {
    expect(coercePropertyValue('date', ' 2026-11-30 ')).toEqual({ ok: true, value: '2026-11-30' })
    expect(coercePropertyValue('date', '2026-02-30')).toEqual({ ok: false, problem: 'bad_date' })
    expect(coercePropertyValue('date', 5)).toEqual({ ok: false, problem: 'bad_date' })
    expect(coercePropertyValue('datetime', '2026-11-30T09:05')).toEqual({
      ok: true,
      value: '2026-11-30T09:05',
    })
    expect(coercePropertyValue('datetime', '2026-11-30 09:05')).toEqual({
      ok: false,
      problem: 'bad_datetime',
    })
  })
  it('list and tags', () => {
    expect(coercePropertyValue('list', 'a, b, a')).toEqual({ ok: true, value: ['a', 'b'] })
    expect(coercePropertyValue('list', [' a ', 2, 'a', ''])).toEqual({
      ok: true,
      value: ['a', '2'],
    })
    expect(coercePropertyValue('tags', '#x, #y/z')).toEqual({ ok: true, value: ['x', 'y/z'] })
    expect(coercePropertyValue('list', null)).toEqual({ ok: true, value: [] })
    expect(coercePropertyValue('list', [{}])).toEqual({ ok: false, problem: 'bad_list' })
    expect(coercePropertyValue('list', 5)).toEqual({ ok: false, problem: 'bad_list' })
    const many = Array.from({ length: MAX_LIST_ITEMS + 1 }, (_, i) => `i${i}`)
    expect(coercePropertyValue('list', many)).toEqual({ ok: false, problem: 'too_many_items' })
    expect(coercePropertyValue('list', ['x'.repeat(200)])).toEqual({
      ok: false,
      problem: 'too_long',
    })
  })
  it('link', () => {
    expect(coercePropertyValue('link', 'https://a.test/x')).toEqual({
      ok: true,
      value: 'https://a.test/x',
    })
    expect(coercePropertyValue('link', '[[Other note]]')).toEqual({
      ok: true,
      value: '[[Other note]]',
    })
    expect(coercePropertyValue('link', '')).toEqual({ ok: true, value: '' })
    expect(coercePropertyValue('link', 'javascript:alert(1)')).toEqual({
      ok: false,
      problem: 'bad_link',
    })
    expect(coercePropertyValue('link', 4)).toEqual({ ok: false, problem: 'bad_link' })
  })
})

describe('type inference and fit', () => {
  it('infers from the value and the name', () => {
    expect(inferPropertyType('x', true)).toBe('checkbox')
    expect(inferPropertyType('x', 3)).toBe('number')
    expect(inferPropertyType('x', ['a'])).toBe('list')
    expect(inferPropertyType('x', '2026-11-30')).toBe('date')
    expect(inferPropertyType('x', '2026-11-30T10:00')).toBe('datetime')
    expect(inferPropertyType('x', 'https://a.test')).toBe('link')
    expect(inferPropertyType('x', 'plain')).toBe('text')
    expect(inferPropertyType('tags', 'a b')).toBe('tags')
    expect(inferPropertyType('aliases', [])).toBe('list')
  })
  it('prefers the declared type, but never over a built in', () => {
    const defs = [
      { name: 'Rating', type: 'number' as const },
      { name: 'tags', type: 'text' as const },
    ]
    expect(effectiveType('rating', '5', defs)).toBe('number')
    expect(effectiveType('tags', 'a', defs)).toBe('tags')
    expect(effectiveType('other', 5)).toBe('number')
  })
  it('tests whether a stored value fits a type', () => {
    expect(valueFitsType('number', 3)).toBe(true)
    expect(valueFitsType('number', '3')).toBe(false)
    expect(valueFitsType('checkbox', false)).toBe(true)
    expect(valueFitsType('date', '2026-11-30')).toBe(true)
    expect(valueFitsType('date', 'soon')).toBe(false)
    expect(valueFitsType('list', ['a'])).toBe(true)
    expect(valueFitsType('list', 'a')).toBe(false)
    expect(valueFitsType('text', 3)).toBe(false)
    expect(valueFitsType('number', null)).toBe(true)
  })
})

describe('describe, set, rename, remove', () => {
  it('lists rows with order, declaration, system and mismatch', () => {
    const rows = describeProperties(
      { zeta: 'z', tags: ['a'], rating: 'high', daily: '2026-11-30', aliases: [] },
      [{ name: 'rating', type: 'number' }],
    )
    expect(rows.map((r) => r.name)).toEqual(['tags', 'aliases', 'daily', 'rating', 'zeta'])
    const rating = rows.find((r) => r.name === 'rating')!
    expect(rating).toMatchObject({ type: 'number', declared: true, mismatch: true, system: false })
    expect(rows.find((r) => r.name === 'daily')!.system).toBe(true)
    expect(rows.find((r) => r.name === 'zeta')!.declared).toBe(false)
  })
  it('sets a value, keeping the existing spelling', () => {
    const r = setProperty({ Status: 'a' }, 'status', 'text', 'b')
    expect(r).toEqual({ ok: true, value: { Status: 'b' } })
    const n = setProperty({}, 'Rating', 'number', '4')
    expect(n).toEqual({ ok: true, value: { Rating: 4 } })
  })
  it('refuses a bad value without touching the object', () => {
    const props = { rating: 3 }
    expect(setProperty(props, 'rating', 'number', 'high')).toEqual({
      ok: false,
      problem: 'bad_number',
    })
    expect(props).toEqual({ rating: 3 })
    expect(setProperty(props, 'daily', 'date', '2026-11-30')).toEqual({
      ok: false,
      problem: 'name_system',
    })
  })
  it('forces the built in type for tags', () => {
    expect(setProperty({}, 'tags', 'text', '#a, b')).toEqual({
      ok: true,
      value: { tags: ['a', 'b'] },
    })
  })
  it('limits how many properties a note holds', () => {
    const props: Record<string, unknown> = {}
    for (let i = 0; i < MAX_PROPERTIES_PER_NOTE; i++) props[`p${i}`] = 'x'
    expect(setProperty(props, 'extra', 'text', 'x')).toEqual({
      ok: false,
      problem: 'too_many_items',
    })
    expect(setProperty(props, 'p1', 'text', 'y').ok).toBe(true)
  })
  it('removes by name but keeps system properties', () => {
    expect(removeProperty({ A: 1, b: 2, daily: '2026-11-30' }, 'a')).toEqual({
      b: 2,
      daily: '2026-11-30',
    })
    expect(removeProperty({ daily: '2026-11-30' }, 'daily')).toEqual({ daily: '2026-11-30' })
  })
  it('renames and refuses a clash', () => {
    expect(renameProperty({ a: 1, b: 2 }, 'a', 'c')).toEqual({ ok: true, value: { c: 1, b: 2 } })
    expect(renameProperty({ a: 1, b: 2 }, 'a', 'B').ok).toBe(false)
    expect(renameProperty({ a: 1 }, 'a', 'A')).toEqual({ ok: true, value: { A: 1 } })
    expect(renameProperty({ a: 1 }, 'missing', 'x').ok).toBe(false)
    expect(renameProperty({ daily: 'x' }, 'daily', 'x').ok).toBe(false)
  })
  it('formats values for display', () => {
    expect(formatPropertyValue('tags', ['a', 'b/c'])).toBe('#a, #b/c')
    expect(formatPropertyValue('list', ['a', 'b'])).toBe('a, b')
    expect(formatPropertyValue('datetime', '2026-11-30T09:05')).toBe('2026-11-30 09:05')
    expect(formatPropertyValue('checkbox', true)).toBe('true')
    expect(formatPropertyValue('text', null)).toBe('')
    expect(formatPropertyValue('number', 4)).toBe('4')
  })
})

describe('property clauses', () => {
  it('parses operators, quotes, existence and negation', () => {
    expect(parsePropertyClause('status:done')).toEqual({
      name: 'status',
      op: ':',
      value: 'done',
      negate: false,
    })
    expect(parsePropertyClause('rating >= 3')).toEqual({
      name: 'rating',
      op: '>=',
      value: '3',
      negate: false,
    })
    expect(parsePropertyClause('due<2026-12-01')).toEqual({
      name: 'due',
      op: '<',
      value: '2026-12-01',
      negate: false,
    })
    expect(parsePropertyClause('a!=b')).toMatchObject({ op: '!=', value: 'b' })
    expect(parsePropertyClause('title="two words"')).toMatchObject({ op: '=', value: 'two words' })
    expect(parsePropertyClause('status')).toEqual({
      name: 'status',
      op: 'exists',
      value: null,
      negate: false,
    })
    expect(parsePropertyClause('x:y', true)!.negate).toBe(true)
    expect(parsePropertyClause('')).toBeNull()
    expect(parsePropertyClause(':x')).toBeNull()
  })
  const props = {
    Status: 'Done',
    rating: 4,
    due: '2026-11-30',
    when: '2026-11-30T09:00',
    flag: true,
    tags: ['project/alpha', 'solo'],
    authors: ['Ada', 'Bob'],
    empty: '',
  }
  const m = (s: string, defs = []) => matchPropertyClause(props, parsePropertyClause(s)!, defs)
  it('matches text by contains and by exact', () => {
    expect(m('status:don')).toBe(true)
    expect(m('status=done')).toBe(true)
    expect(m('status=don')).toBe(false)
    expect(m('status!=open')).toBe(true)
    expect(m('missing!=x')).toBe(true)
    expect(m('missing:x')).toBe(false)
  })
  it('compares numbers', () => {
    expect(m('rating>3')).toBe(true)
    expect(m('rating>=4')).toBe(true)
    expect(m('rating<4')).toBe(false)
    expect(m('rating<=4')).toBe(true)
    expect(m('rating=4')).toBe(true)
    expect(m('rating>abc')).toBe(false)
  })
  it('compares dates and date times', () => {
    expect(m('due<2026-12-01')).toBe(true)
    expect(m('due>2026-11-30')).toBe(false)
    expect(m('due>=2026-11-30')).toBe(true)
    expect(m('when<2026-12-01')).toBe(true)
    expect(m('when>2026-11-30T08:00')).toBe(true)
    expect(m('due<soon')).toBe(false)
  })
  it('matches checkboxes, lists and nested tags', () => {
    expect(m('flag:true')).toBe(true)
    expect(m('flag:no')).toBe(false)
    expect(m('authors:ada')).toBe(true)
    expect(m('authors=ada')).toBe(true)
    expect(m('tags:project')).toBe(true)
    expect(m('tags:#project/alpha')).toBe(true)
    expect(m('tags=project')).toBe(false)
    expect(m('tags:proj')).toBe(false)
  })
  it('checks existence, ignoring empty values', () => {
    expect(m('status')).toBe(true)
    expect(m('empty')).toBe(false)
    expect(m('missing')).toBe(false)
  })
  it('negates and combines', () => {
    expect(matchPropertyClause(props, parsePropertyClause('status:done', true)!)).toBe(false)
    expect(matchPropertyClause(props, parsePropertyClause('missing:x', true)!)).toBe(true)
    const clauses = [parsePropertyClause('rating>3')!, parsePropertyClause('flag:true')!]
    expect(matchPropertyClauses(props, clauses)).toBe(true)
    expect(matchPropertyClauses(props, [...clauses, parsePropertyClause('status:open')!])).toBe(
      false,
    )
    expect(matchPropertyClauses(props, [])).toBe(true)
  })
  it('uses a declared type over the shape of the value', () => {
    const p = { code: '10' }
    const defs = [{ name: 'code', type: 'number' as const }]
    expect(matchPropertyClause(p, parsePropertyClause('code>9')!, defs)).toBe(true)
    expect(matchPropertyClause(p, parsePropertyClause('code>9')!)).toBe(false)
  })
})

describe('usage', () => {
  it('counts names across notes, folds case and skips system names', () => {
    const usage = propertyUsage([
      { Status: 'a', daily: '2026-11-30' },
      { status: 'b', rating: 3 },
      { Status: 'c' },
    ])
    expect(usage).toEqual([
      { name: 'Status', count: 3, types: ['text'] },
      { name: 'rating', count: 1, types: ['number'] },
    ])
    expect(propertyUsage([])).toEqual([])
  })
})
