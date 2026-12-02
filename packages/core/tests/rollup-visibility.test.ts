/**
 * PRM-036 through the rollup engine: a reader whose related rows are partly withheld gets their own
 * value and a `partial` flag, never the owner's number.
 */
import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  computeFormulaTable,
  computeRollupTable,
  createDatabase,
  localLookup,
  setCell,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tasks',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(7), name: 'Score', type: 'number' })
  s = addProperty(s, {
    id: id(11),
    name: 'Depends on',
    type: 'relation',
    config: { relationId: id(1), cardinality: 'many' },
  })
  s = addProperty(s, {
    id: id(12),
    name: 'Total score',
    type: 'rollup',
    config: { relationId: id(11), targetPropertyId: id(7), aggregation: 'sum' },
  })
  s = addProperty(s, {
    id: id(13),
    name: 'Links',
    type: 'rollup',
    config: { relationId: id(11), aggregation: 'count_all' },
  })
  s = addRow(s, { id: id(20), pageId: id(30), title: 'One', values: { [id(7)]: 10 } }, 10)
  s = addRow(s, { id: id(21), pageId: id(31), title: 'Two', values: { [id(7)]: 20 } }, 10)
  s = addRow(s, { id: id(22), pageId: id(32), title: 'Parent', values: {} }, 10)
  return setCell(s, id(22), id(11), [id(20), id(21)], 10)
}

describe('a rollup read by someone who cannot open one related row', () => {
  it('is exact for the owner: no visibility means every row', () => {
    const s = seed()
    const table = computeRollupTable(s, s.rows, localLookup(s))
    expect(table.values.get(`${id(22)}:${id(12)}`)).toBe(30)
    expect(table.values.get(`${id(22)}:${id(13)}`)).toBe(2)
    expect(table.partials.size).toBe(0)
  })

  it('shows the reader their own total, marks it partial, and never the owner number', () => {
    const s = seed()
    const table = computeRollupTable(s, s.rows, localLookup(s), {
      canRead: (rowId) => rowId !== id(21),
    })
    expect(table.values.get(`${id(22)}:${id(12)}`)).toBe(10)
    expect(table.values.get(`${id(22)}:${id(13)}`)).toBe(1)
    expect(table.partials.get(`${id(22)}:${id(12)}`)).toBe(true)
    expect(table.partials.get(`${id(22)}:${id(13)}`)).toBe(true)
  })

  it('does not mark a cell partial when every related row is readable', () => {
    const s = seed()
    const table = computeRollupTable(s, s.rows, localLookup(s), { canRead: () => true })
    expect(table.values.get(`${id(22)}:${id(12)}`)).toBe(30)
    expect(table.partials.size).toBe(0)
  })
})

describe('a formula that reads a hidden row', () => {
  function withFormula(): DatabaseState {
    let s = seed()
    s = addProperty(s, {
      id: id(14),
      name: 'Reach',
      type: 'formula',
      config: { formula: 'prop("Depends on")' },
    })
    return s
  }

  it('computes normally when every row is readable', () => {
    const s = withFormula()
    const table = computeFormulaTable(s, s.rows, {})
    const cell = table.get(id(22))?.[id(14)]
    expect(cell?.ok).toBe(true)
  })

  it('is an error state, not zero, when an input row is hidden (rule 3)', () => {
    const s = withFormula()
    const table = computeFormulaTable(s, s.rows, { canRead: (rowId) => rowId !== id(21) })
    const cell = table.get(id(22))?.[id(14)]
    expect(cell?.ok).toBe(false)
    expect(cell && !cell.ok && cell.error.label).toBe('Restricted input')
    expect(cell && !cell.ok && cell.error.code).toBe('restricted_input')
  })

  it('leaves a formula alone when none of its references are hidden', () => {
    const s = withFormula()
    // A row with no relation value reads no other row, so nothing of its formula is restricted.
    const table = computeFormulaTable(s, [s.rows.find((r) => r.id === id(20))!], {
      canRead: (rowId) => rowId !== id(21),
    })
    expect(table.get(id(20))?.[id(14)]?.ok).toBe(true)
  })
})
