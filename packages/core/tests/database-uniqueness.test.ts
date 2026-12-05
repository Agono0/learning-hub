/** DBS-465: unique value constraints, normalized comparison and the hard rejection at commit. */
import { describe, expect, it } from 'vitest'
import {
  DatabaseError,
  addProperty,
  addRow,
  assertRowValid,
  assertUniqueConfig,
  createDatabase,
  duplicateGroups,
  normalizeUnique,
  setCell,
  supportsUnique,
  uniqueConflict,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Customers',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Code', type: 'text', config: { unique: true } })
  s = addProperty(s, { id: id(7), name: 'Total', type: 'number', config: {} })
  s = addRow(s, { id: id(20), pageId: id(30), title: 'Ada', values: { [id(6)]: 'A-1' } }, 1)
  s = addRow(s, { id: id(21), pageId: id(31), title: 'Grace', values: { [id(6)]: 'A-2' } }, 2)
  return s
}

const property = (state: DatabaseState, n: number) => state.properties.find((p) => p.id === id(n))!

describe('unique value constraints (DBS-465)', () => {
  it('supports the pinned type list only', () => {
    for (const t of ['text', 'number', 'unique_id'] as const) expect(supportsUnique(t)).toBe(true)
    for (const t of ['multi_select', 'relation', 'select', 'checkbox'] as const)
      expect(supportsUnique(t)).toBe(false)
  })

  it('normalizes text by trimming and case-folding, so "Ada" and "ada " collide', () => {
    const s = seed()
    const code = property(s, 6)
    expect(normalizeUnique(code, 'Ada')).toBe(normalizeUnique(code, 'ada  '))
    expect(normalizeUnique(code, '   ')).toBeNull()
    expect(normalizeUnique(code, null)).toBeNull()
  })

  it('compares a number by value and a stored id by its number', () => {
    const s = seed()
    expect(normalizeUnique(property(s, 7), 5)).toBe('5')
    const idProperty = { ...property(s, 6), type: 'unique_id' as const }
    expect(normalizeUnique(idProperty, '0042')).toBe('42')
    expect(normalizeUnique(idProperty, 42)).toBe('42')
  })

  it('finds the colliding row and never the row being written', () => {
    const s = seed()
    expect(uniqueConflict(s.properties, s.rows, id(6), 'a-1')?.id).toBe(id(20))
    expect(uniqueConflict(s.properties, s.rows, id(6), 'A-1', id(20))).toBeNull()
    expect(uniqueConflict(s.properties, s.rows, id(6), 'A-9')).toBeNull()
    // A property without the flag never conflicts, however many rows share the value.
    expect(uniqueConflict(s.properties, s.rows, id(7), 5)).toBeNull()
  })

  it('lists the duplicate groups a flagged property already holds', () => {
    let s = seed()
    s = setCell(s, id(21), id(6), ' a-1 ', 3)
    const groups = duplicateGroups(s.properties, s.rows)
    expect(groups).toHaveLength(1)
    expect(groups[0]).toMatchObject({ propertyId: id(6), value: 'a-1' })
    expect(groups[0]!.rowIds).toEqual([id(20), id(21)])
  })

  it('refuses turning the flag on over existing duplicates and names the rows', () => {
    let s = seed()
    s = setCell(s, id(21), id(6), 'A-1', 3)
    const flagged = { ...property(s, 6), config: { ...property(s, 6).config, unique: true } }
    expect(() => assertUniqueConfig(flagged, s.rows)).toThrow(DatabaseError)
    expect(() => assertUniqueConfig(flagged, s.rows)).toThrow(/already has 1 duplicate value/)
    // Without duplicates the same flag is accepted.
    expect(() => assertUniqueConfig(flagged, s.rows.slice(0, 1))).not.toThrow()
  })

  it('refuses a duplicate on commit and saves it as a draft', () => {
    const s = seed()
    const duplicate = {
      ...s.rows.find((r) => r.id === id(21))!,
      values: { [id(6)]: 'a-1' },
    }
    expect(() => assertRowValid(s.properties, duplicate, 'draft', s.rows)).not.toThrow()
    expect(() => assertRowValid(s.properties, duplicate, 'commit', s.rows)).toThrow(
      /already holds this value/,
    )
  })
})
