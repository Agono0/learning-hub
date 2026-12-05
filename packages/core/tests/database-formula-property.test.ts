import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  computeFormulaTable,
  configureProperty,
  createDatabase,
  formulaCellText,
  renameProperty,
  setCell,
  validateCell,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Budget',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Amount', type: 'number' })
  s = addRow(s, { id: id(10), pageId: id(11), title: 'Rent' }, 1)
  return setCell(s, id(10), id(6), 20, 2)
}

describe('formula property', () => {
  it('defaults to empty formula text and rejects non-string config', () => {
    const s = addProperty(seed(), { id: id(7), name: 'Double', type: 'formula' })
    expect(s.properties.at(-1)?.config).toEqual({ formula: '' })
    expect(() =>
      addProperty(seed(), { id: id(7), name: 'Bad', type: 'formula', config: {} }),
    ).toThrow()
    expect(() =>
      addProperty(seed(), {
        id: id(7),
        name: 'Bad',
        type: 'formula',
        config: { formula: 1 as unknown as string },
      }),
    ).toThrow()
  })

  it('refuses to write a cell into a formula property', () => {
    const s = addProperty(seed(), {
      id: id(7),
      name: 'Double',
      type: 'formula',
      config: { formula: 'prop("Amount") * 2' },
    })
    expect(() => setCell(s, id(10), id(7), 5, 3)).toThrow()
    expect(() => validateCell(s.properties.at(-1)!, 5)).toThrow()
  })

  it('computes values on read', () => {
    const s = addProperty(seed(), {
      id: id(7),
      name: 'Double',
      type: 'formula',
      config: { formula: 'prop("Amount") * 2' },
    })
    const table = computeFormulaTable(s, s.rows, { now: 0 })
    expect(formulaCellText(table.get(id(10))?.[id(7)])).toBe('40')
  })

  it('shows an error label for a broken formula and for a division by zero', () => {
    let s = addProperty(seed(), {
      id: id(7),
      name: 'Bad',
      type: 'formula',
      config: { formula: '1 +' },
    })
    s = addProperty(s, { id: id(8), name: 'Zero', type: 'formula', config: { formula: '1 / 0' } })
    const row = computeFormulaTable(s, s.rows, { now: 0 }).get(id(10))!
    expect(formulaCellText(row[id(7)])).toBe('#PARSE')
    expect(formulaCellText(row[id(8)])).toBe('#DIV/0')
  })

  it('refuses a formula loop on add and on configure', () => {
    let s = addProperty(seed(), {
      id: id(7),
      name: 'A',
      type: 'formula',
      config: { formula: '1' },
    })
    s = addProperty(s, { id: id(8), name: 'B', type: 'formula', config: { formula: 'prop("A")' } })
    expect(() => configureProperty(s, id(7), { formula: 'prop("B")' })).toThrow(/loop/)
    expect(() =>
      addProperty(seed(), {
        id: id(7),
        name: 'Self',
        type: 'formula',
        config: { formula: 'prop("Self")' },
      }),
    ).toThrow(/loop/)
  })

  it('rewrites formulas when a referenced property is renamed', () => {
    let s = addProperty(seed(), {
      id: id(7),
      name: 'Double',
      type: 'formula',
      config: { formula: 'prop("Amount") * 2' },
    })
    s = renameProperty(s, id(6), 'Cost')
    expect(s.properties.at(-1)?.config.formula).toBe('prop("Cost") * 2')
    const table = computeFormulaTable(s, s.rows, { now: 0 })
    expect(formulaCellText(table.get(id(10))?.[id(7)])).toBe('40')
  })

  it('reads another formula and recomputes after a cell edit', () => {
    let s = addProperty(seed(), {
      id: id(7),
      name: 'Double',
      type: 'formula',
      config: { formula: 'prop("Amount") * 2' },
    })
    s = addProperty(s, {
      id: id(8),
      name: 'Plus',
      type: 'formula',
      config: { formula: 'prop("Double") + 1' },
    })
    s = setCell(s, id(10), id(6), 5, 3)
    const row = computeFormulaTable(s, s.rows, { now: 0 }).get(id(10))!
    expect(formulaCellText(row[id(8)])).toBe('11')
  })
})
