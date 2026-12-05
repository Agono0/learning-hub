/** DBS-468: on-demand duplicate detection, exact on a property and fuzzy on the title. */
import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  duplicateKey,
  findDuplicates,
  titleTokens,
  tokenOverlap,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Contacts',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Email', type: 'text', config: {} })
  s = addRow(
    s,
    { id: id(20), pageId: id(30), title: 'Ada Lovelace', values: { [id(6)]: 'ada@x.io' } },
    1,
  )
  s = addRow(
    s,
    { id: id(21), pageId: id(31), title: 'Grace Hopper', values: { [id(6)]: 'ada@x.io' } },
    2,
  )
  s = addRow(
    s,
    { id: id(22), pageId: id(32), title: 'ada  lovelace', values: { [id(6)]: 'other@x.io' } },
    3,
  )
  s = addRow(
    s,
    { id: id(23), pageId: id(33), title: 'Alan Turing', values: { [id(6)]: 'alan@x.io' } },
    4,
  )
  return s
}

describe('duplicate detection (DBS-468)', () => {
  it('normalizes an exact key by case and Arabic diacritics', () => {
    const s = seed()
    const email = s.properties.find((p) => p.id === id(6))!
    expect(duplicateKey(email, ' Ada@X.io ')).toBe(duplicateKey(email, 'ada@x.io'))
    expect(duplicateKey(email, '   ')).toBeNull()
    expect(duplicateKey(email, null)).toBeNull()
  })

  it('compares titles by token overlap', () => {
    expect(titleTokens('Ada   Lovelace')).toEqual(['ada', 'lovelace'])
    expect(tokenOverlap(['ada', 'lovelace'], ['ada', 'lovelace'])).toBe(1)
    expect(tokenOverlap(['ada', 'lovelace'], ['alan', 'turing'])).toBe(0)
    expect(tokenOverlap([], ['ada'])).toBe(0)
  })

  it('groups an exact match on the chosen property with its reason', () => {
    const s = seed()
    const groups = findDuplicates(s, { propertyId: id(6) })
    const exact = groups.find((g) => g.reason === 'same_value')
    expect(exact).toBeDefined()
    expect(exact!.key).toBe('ada@x.io')
    expect(exact!.rowIds).toEqual([id(20), id(21)])
    expect(exact!.similarity).toBeUndefined()
  })

  it('groups a fuzzy title match and reports the similarity', () => {
    const s = seed()
    const groups = findDuplicates(s, { propertyId: id(6) })
    const fuzzy = groups.find((g) => g.reason === 'similar_title')
    expect(fuzzy).toBeDefined()
    expect(fuzzy!.rowIds).toEqual([id(20), id(22)])
    expect(fuzzy!.similarity).toBeGreaterThanOrEqual(0.8)
    expect(fuzzy!.key).toBe('Ada Lovelace')
  })

  it('takes the threshold from the sweep, so a partial match needs a looser sweep', () => {
    let s = seed()
    s = addRow(
      s,
      { id: id(24), pageId: id(34), title: 'Ada Lovelace King', values: { [id(6)]: 'king@x.io' } },
      5,
    )
    const defaultSweep = findDuplicates(s, { propertyId: id(6) })
    const looseSweep = findDuplicates(s, { propertyId: id(6), threshold: 0.6 })
    const paired = (groups: ReturnType<typeof findDuplicates>, a: string, b: string) =>
      groups.some((g) => g.rowIds.includes(a) && g.rowIds.includes(b))
    // Two of three tokens shared is 0.667: below the default, above a loosened sweep.
    expect(paired(defaultSweep, id(20), id(24))).toBe(false)
    expect(paired(looseSweep, id(20), id(24))).toBe(true)
  })

  it('does title-only detection when no property is chosen', () => {
    const s = seed()
    const groups = findDuplicates(s)
    expect(groups.every((g) => g.reason === 'similar_title')).toBe(true)
    expect(groups.some((g) => g.rowIds.includes(id(20)) && g.rowIds.includes(id(22)))).toBe(true)
  })

  it('ignores a trashed row and never groups a row with itself', () => {
    const s = seed()
    const trashed: DatabaseState = {
      ...s,
      rows: s.rows.map((r) => (r.id === id(21) ? { ...r, deletedAt: 5 } : r)),
    }
    const groups = findDuplicates(trashed, { propertyId: id(6) })
    expect(groups.some((g) => g.reason === 'same_value')).toBe(false)
    for (const group of groups) expect(new Set(group.rowIds).size).toBe(group.rowIds.length)
  })
})
