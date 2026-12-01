import { describe, expect, it } from 'vitest'
import {
  createDatabase,
  addProperty,
  addRow,
  validateFilter,
  matchesFilter,
  DATABASE_LIMITS,
  type Filter,
} from '../src/databases/index'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
function seed() {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'DB',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Number', type: 'number' })
  s = addProperty(s, {
    id: id(7),
    name: 'Tags',
    type: 'multi_select',
    config: {
      options: [
        { id: 'a', label: 'A', color: 'red' },
        { id: 'b', label: 'B', color: 'blue' },
      ],
    },
  })
  return addRow(
    s,
    { id: id(10), pageId: id(11), title: 'أحمد Study', values: { [id(6)]: 0, [id(7)]: ['a'] } },
    1,
  )
}
describe('typed filters', () => {
  it('evaluates nested groups and Unicode text', () => {
    const s = seed()
    const f: Filter = {
      op: 'and',
      items: [
        { propertyId: id(4), operator: 'contains', value: 'أحمد' },
        {
          op: 'or',
          items: [
            { propertyId: id(6), operator: 'gt', value: 2 },
            { propertyId: id(6), operator: 'eq', value: 0 },
          ],
        },
      ],
    }
    validateFilter(s, f)
    expect(matchesFilter(s, s.rows[0], f, 'ar')).toBe(true)
  })
  it.each([
    ['gt', false],
    ['gte', true],
    ['lt', false],
    ['lte', true],
    ['eq', true],
    ['neq', false],
  ] as const)('compares zero with %s', (operator, answer) => {
    const s = seed()
    expect(matchesFilter(s, s.rows[0], { propertyId: id(6), operator, value: 0 })).toBe(answer)
  })
  it('evaluates multi-select membership, empty, and missing values separately', () => {
    const s = seed(),
      r = s.rows[0]
    expect(matchesFilter(s, r, { propertyId: id(7), operator: 'any', value: ['b', 'a'] })).toBe(
      true,
    )
    expect(matchesFilter(s, r, { propertyId: id(7), operator: 'all', value: ['b', 'a'] })).toBe(
      false,
    )
    expect(
      matchesFilter(s, { ...r, values: {} }, { propertyId: id(6), operator: 'lt', value: 2 }),
    ).toBe(false)
    expect(matchesFilter(s, r, { propertyId: id(6), operator: 'empty' })).toBe(false)
  })
  it('rejects incompatible operators, bad values and unknown properties before a scan', () => {
    const s = seed()
    for (const f of [
      { propertyId: id(6), operator: 'contains', value: 'x' },
      { propertyId: id(6), operator: 'gt', value: '1' },
      { propertyId: id(99), operator: 'eq', value: 1 },
    ])
      expect(() => validateFilter(s, f as Filter)).toThrow()
  })
  it('bounds cyclic, deeply nested and wide filter input', () => {
    const s = seed()
    const f: Filter = { op: 'and', items: [] }
    f.items.push(f)
    expect(() => validateFilter(s, f)).toThrow('limit')
    expect(() =>
      validateFilter(s, {
        op: 'and',
        items: Array.from({ length: 101 }, () => ({ propertyId: id(6), operator: 'empty' })),
      }),
    ).toThrow('limit')
  })
  it('holds the depth and clause boundaries exactly, not approximately', () => {
    const s = seed()
    const leaf = { propertyId: id(6), operator: 'empty' as const }
    // The root sits at depth 0, so a leaf wrapped in filterDepth groups sits exactly on the limit.
    let atLimit: Filter = leaf
    for (let i = 0; i < DATABASE_LIMITS.filterDepth; i++) atLimit = { op: 'and', items: [atLimit] }
    expect(() => validateFilter(s, atLimit)).not.toThrow()
    expect(() => validateFilter(s, { op: 'and', items: [atLimit] })).toThrow('limit')

    // Every node counts, the group included, so a group holds one fewer clause than the cap.
    const clauses = (n: number): Filter => ({
      op: 'and',
      items: Array.from({ length: n }, () => leaf),
    })
    expect(() => validateFilter(s, clauses(DATABASE_LIMITS.filterConditions - 1))).not.toThrow()
    expect(() => validateFilter(s, clauses(DATABASE_LIMITS.filterConditions))).toThrow('limit')
  })

  it('defines empty conjunction/disjunction without dropping rows silently', () => {
    const s = seed()
    expect(matchesFilter(s, s.rows[0], { op: 'and', items: [] })).toBe(true)
    expect(matchesFilter(s, s.rows[0], { op: 'or', items: [] })).toBe(false)
  })
})
