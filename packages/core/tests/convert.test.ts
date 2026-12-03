import { describe, expect, it } from 'vitest'
import { addProperty, addRow, setCell, createDatabase } from '../src/databases/operations'
import { validateDatabase } from '../src/databases/integrity'
import {
  PROPERTY_TYPES,
  DatabaseError,
  type DatabaseState,
  type PropertyType,
} from '../src/databases/types'
import {
  CONVERSION_REFUSAL_MESSAGES,
  CONVERSION_UNDO_MS,
  convertProperty,
  planConversion,
  undoConversion,
} from '../src/databases/convert'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const NOW = 1000
const seed = () =>
  createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'دراسة',
    titlePropertyId: id(4),
    viewId: id(5),
  })

/** A database with one extra property (id 6) of the given type and one row per value. */
function withColumn(type: 'text' | 'number', values: Array<string | number>): DatabaseState {
  let s = addProperty(seed(), { id: id(6), name: 'Value', type })
  values.forEach((v, i) => {
    s = addRow(s, { id: id(10 + i), pageId: id(20 + i), title: `Row ${i}` }, NOW)
    s = setCell(s, id(10 + i), id(6), v, NOW)
  })
  return s
}

/** The error code thrown by fn, or null when it returns normally. */
function thrownCode(fn: () => unknown): string | null {
  try {
    fn()
    return null
  } catch (e) {
    return e instanceof DatabaseError ? e.code : 'unexpected'
  }
}

describe('property type conversion matrix', () => {
  it('text to number reads plain and grouped decimals and lists the unreadable ones', () => {
    const s = withColumn('text', ['12', ' 1,234.5 ', 'abc'])
    const plan = planConversion(s, id(6), 'number')
    expect(plan.kind).toBe('parse')
    expect(plan.refusal).toBeNull()
    expect(plan.failedRowIds).toEqual([id(12)])
    const out = convertProperty(s, id(6), 'number', { now: NOW + 1 })
    validateDatabase(out.state)
    expect(out.state.rows.map((r) => r.values[id(6)])).toEqual([12, 1234.5, null])
  })

  it('text to select builds options from distinct trimmed labels in first-seen order', () => {
    const s = withColumn('text', ['Red', ' Red ', 'Blue'])
    const out = convertProperty(s, id(6), 'select', { now: NOW + 1 })
    validateDatabase(out.state)
    const prop = out.state.properties.find((p) => p.id === id(6))
    expect(prop?.config.options?.map((o) => o.label)).toEqual(['Red', 'Blue'])
    expect(out.state.rows.map((r) => r.values[id(6)])).toEqual(['o1', 'o1', 'o2'])
  })

  it('number to select is lossy and needs confirmation before it runs', () => {
    const s = withColumn('number', [3, 3, 7])
    const plan = planConversion(s, id(6), 'select')
    expect(plan.kind).toBe('lossy')
    expect(plan.requiresConfirmation).toBe(true)
    expect(thrownCode(() => convertProperty(s, id(6), 'select', { now: NOW + 1 }))).toBe(
      'confirmation_required',
    )
    const out = convertProperty(s, id(6), 'select', { now: NOW + 1, confirmLoss: true })
    validateDatabase(out.state)
    expect(out.state.rows.map((r) => r.values[id(6)])).toEqual(['o1', 'o1', 'o2'])
  })

  it('refuses computed targets, the title target, and pairs outside the matrix', () => {
    const s = withColumn('number', [1])
    for (const to of ['formula', 'rollup', 'created_time', 'edited_time'] as const) {
      expect(planConversion(s, id(6), to).refusal).toBe('forbidden')
    }
    expect(planConversion(s, id(6), 'title').refusal).toBe('title_exists')
    expect(planConversion(s, id(6), 'date').refusal).toBe('not_offered')
    expect(planConversion(s, id(6), 'number').refusal).toBe('not_offered')
  })

  it('refuses when a view filter on the property would not validate after the change', () => {
    const s = withColumn('text', ['a'])
    const filtered: DatabaseState = {
      ...s,
      views: s.views.map((v) => ({
        ...v,
        config: {
          ...v.config,
          filter: {
            op: 'and',
            items: [{ propertyId: id(6), operator: 'text.contains', value: 'a' }],
          },
        },
      })),
    }
    const plan = planConversion(filtered, id(6), 'number')
    expect(plan.refusal).toBe('stale_clauses')
    expect(plan.staleClauses).toBe(1)
    expect(thrownCode(() => convertProperty(filtered, id(6), 'number', { now: NOW }))).toBe(
      'stale_clauses',
    )
  })

  it('undo restores the exact prior property and cell values', () => {
    const s = withColumn('text', ['12', 'x'])
    const out = convertProperty(s, id(6), 'number', { now: NOW + 1 })
    const undone = undoConversion(out.state, out.undo, NOW + 2)
    validateDatabase(undone)
    expect(undone).toEqual(s)
    expect(out.undo.expiresAt).toBe(NOW + 1 + CONVERSION_UNDO_MS)
  })

  it('undo refuses after 30 days and when a converted cell was edited since', () => {
    const s = withColumn('text', ['12'])
    const out = convertProperty(s, id(6), 'number', { now: NOW + 1 })
    expect(thrownCode(() => undoConversion(out.state, out.undo, out.undo.expiresAt + 1))).toBe(
      'undo_expired',
    )
    const edited = setCell(out.state, id(10), id(6), 99, NOW + 5)
    expect(thrownCode(() => undoConversion(edited, out.undo, NOW + 6))).toBe('undo_conflict')
  })
})

/** The expected plan kind for every source and target pair, written out so a change to the matrix shows up here. */
const ALLOWED: Record<string, 'direct' | 'parse' | 'lossy'> = {
  'number>text': 'direct',
  'select>multi_select': 'direct',
  'text>number': 'parse',
  'text>date': 'parse',
  'text>select': 'parse',
  'number>select': 'lossy',
  'date>text': 'lossy',
  'relation>text': 'lossy',
  'formula>text': 'lossy',
}
const COMPUTED_TARGETS = ['formula', 'rollup', 'created_time', 'edited_time']

/** A database whose property id 6 is retyped to `type` without rows, so each pair is planned alone. */
function retyped(type: PropertyType): DatabaseState {
  const base = withColumn('number', [])
  return {
    ...base,
    properties: base.properties.map((p) => (p.id === id(6) ? { ...p, type } : p)),
  }
}

describe('property type conversion pair matrix', () => {
  const pairs = PROPERTY_TYPES.flatMap((from) =>
    PROPERTY_TYPES.filter((to) => to !== from).map((to) => [from, to] as const),
  )

  it.each(pairs)('%s to %s is planned as the matrix says', (from, to) => {
    const key = `${from}>${to}`
    const plan = planConversion(retyped(from), id(6), to, {
      related: new Map(),
      computed: new Map(),
    })
    if (ALLOWED[key]) {
      expect(plan.kind).toBe(ALLOWED[key])
      expect(plan.refusal).toBeNull()
    } else if (to === 'title') {
      expect(plan.refusal).toBe('title_exists')
    } else if (COMPUTED_TARGETS.includes(to) || (from === 'select' && to === 'relation')) {
      expect(plan.refusal).toBe('forbidden')
    } else {
      expect(plan.refusal).toBe('not_offered')
    }
    expect(plan.kind === null).toBe(plan.refusal !== null)
  })

  it('refuses select to relation with the forbidden reason and an explanation', () => {
    const plan = planConversion(retyped('select'), id(6), 'relation')
    expect(plan.refusal).toBe('forbidden')
    expect(CONVERSION_REFUSAL_MESSAGES.forbidden).toMatch(/conversion target/)
  })

  it('number to text keeps each value as its canonical text and applies directly', () => {
    const s = withColumn('number', [3, 12.5])
    const plan = planConversion(s, id(6), 'text')
    expect(plan.kind).toBe('direct')
    expect(plan.requiresConfirmation).toBe(false)
    const out = convertProperty(s, id(6), 'text', { now: NOW + 1 })
    validateDatabase(out.state)
    expect(out.state.rows.map((r) => r.values[id(6)])).toEqual(['3', '12.5'])
  })

  it('text to date parses ISO days and empties the ones it cannot read', () => {
    const s = withColumn('text', ['2026-03-01', 'soon'])
    const plan = planConversion(s, id(6), 'date')
    expect(plan.kind).toBe('parse')
    expect(plan.failedRowIds).toEqual([id(11)])
    const out = convertProperty(s, id(6), 'date', { now: NOW + 1 })
    validateDatabase(out.state)
    expect(out.state.rows[0].values[id(6)]).toMatchObject({ start: '2026-03-01' })
    expect(out.state.rows[1].values[id(6)]).toBeNull()
  })

  it('select to multi-select wraps each option id in a list without losing values', () => {
    let s = addProperty(seed(), {
      id: id(6),
      name: 'Tag',
      type: 'select',
      config: { options: [{ id: id(30), label: 'Red', color: 'red' }] },
    })
    s = addRow(s, { id: id(10), pageId: id(20), title: 'Row' }, NOW)
    s = setCell(s, id(10), id(6), id(30), NOW)
    const out = convertProperty(s, id(6), 'multi_select', { now: NOW + 1 })
    validateDatabase(out.state)
    expect(out.state.rows[0].values[id(6)]).toEqual([id(30)])
  })
})

describe('option overflow on conversion to select', () => {
  it('a text value with no option is emptied only after the loss is confirmed', () => {
    const labels = Array.from({ length: 1001 }, (_, i) => `Label ${i}`)
    const s = withColumn('text', labels)
    const plan = planConversion(s, id(6), 'select')
    expect(plan.kind).toBe('parse')
    expect(plan.refusal).toBeNull()
    expect(plan.overflowValues).toEqual(['Label 1000'])
    expect(plan.requiresConfirmation).toBe(true)
    expect(thrownCode(() => convertProperty(s, id(6), 'select', { now: NOW + 1 }))).toBe(
      'confirmation_required',
    )
    const out = convertProperty(s, id(6), 'select', { now: NOW + 1, confirmLoss: true })
    validateDatabase(out.state)
    expect(out.state.rows[999]?.values[id(6)]).not.toBeNull()
    expect(out.state.rows[1000]?.values[id(6)]).toBeNull()
  })

  it('a conversion with every value matched needs no confirmation', () => {
    const s = withColumn('text', ['Yes', 'No', 'Yes'])
    const plan = planConversion(s, id(6), 'select')
    expect(plan.overflowValues).toEqual([])
    expect(plan.requiresConfirmation).toBe(false)
    expect(thrownCode(() => convertProperty(s, id(6), 'select', { now: NOW + 1 }))).toBeNull()
  })
})
