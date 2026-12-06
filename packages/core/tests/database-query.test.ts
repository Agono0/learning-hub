import { describe, expect, it } from 'vitest'
import {
  createDatabase,
  addProperty,
  addRow,
  queryDatabase,
  setRowDeleted,
  type DatabaseState,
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
    name: 'Status',
    type: 'select',
    config: {
      options: [
        { id: 'b', label: 'ثان', color: 'red' },
        { id: 'a', label: 'أول', color: 'blue' },
      ],
    },
  })
  for (let n = 10; n < 14; n++)
    s = addRow(
      s,
      {
        id: id(n),
        pageId: id(n + 100),
        title: n === 10 ? 'عنوان' : 'Study' + n,
        values: n === 13 ? {} : { [id(6)]: n % 2, [id(7)]: n % 2 ? 'a' : 'b' },
      },
      1,
    )
  return s
}
describe('database query baseline', () => {
  it('sorts ties by stored position then id and leaves source unchanged', () => {
    const s = seed(),
      v = {
        ...s.views[0],
        config: { ...s.views[0].config, sorts: [{ propertyId: id(6), direction: 'asc' as const }] },
      }
    expect(queryDatabase(s, v).rows.map((r) => r.id)).toEqual([id(10), id(12), id(11), id(13)])
    expect(s.rows.map((r) => r.id)).toEqual([id(10), id(11), id(12), id(13)])
  })
  it('keeps empty last for descending and excludes trashed rows', () => {
    const s = setRowDeleted(seed(), id(11), true, 2),
      v = {
        ...s.views[0],
        config: {
          ...s.views[0].config,
          sorts: [{ propertyId: id(6), direction: 'desc' as const }],
        },
      }
    expect(queryDatabase(s, v).rows.map((r) => r.id)).toEqual([id(10), id(12), id(13)])
  })
  it('groups option ids in option order with a distinct null bucket and window counts', () => {
    const s = seed(),
      v = { ...s.views[0], config: { ...s.views[0].config, groupBy: id(7) } }
    const q = queryDatabase(s, v)
    expect(q.groups.map((g) => g.key)).toEqual(['b', 'a', null])
    expect(q.groups[0].label).toBe('ثان')
    expect(queryDatabase(s, v, { limit: 2 }).nextOffset).toBe(2)
    expect(queryDatabase(s, v, { offset: 2, limit: 2 }).nextOffset).toBeNull()
  })
  it('searches Unicode titles and formatted select labels within active properties', () => {
    const s = seed()
    expect(queryDatabase(s, s.views[0], { search: 'عنوان', locale: 'ar' }).total).toBe(1)
    expect(queryDatabase(s, s.views[0], { search: 'ثان', locale: 'ar' }).total).toBe(2)
  })
  it('folds the quick filter like a contains clause and ignores whitespace-only text', () => {
    const s = seed()
    expect(queryDatabase(s, s.views[0], { search: '   ' }).total).toBe(
      queryDatabase(s, s.views[0]).total,
    )
    expect(queryDatabase(s, s.views[0], { search: ' عنوان ' }).total).toBe(1)
    expect(queryDatabase(s, s.views[0], { search: 'عنوان'.normalize('NFD') }).total).toBe(1)
    expect(queryDatabase(s, s.views[0], { search: 'STUDY' }).total).toBe(3)
  })
  it('composes the quick filter with the view filter as AND', () => {
    const s = seed(),
      v = {
        ...s.views[0],
        config: {
          ...s.views[0].config,
          filter: {
            op: 'and' as const,
            items: [{ propertyId: id(4), operator: 'text.contains' as const, value: 'Study' }],
          },
        },
      }
    expect(queryDatabase(s, v, { search: 'Study1' }).rows.map((r) => r.id)).toEqual([
      id(11),
      id(12),
      id(13),
    ])
    expect(queryDatabase(s, v, { search: 'عنوان' }).total).toBe(0)
  })
  it('handles bounded windows and rejects unsupported config before scanning', () => {
    const s = seed()
    expect(() => queryDatabase(s, s.views[0], { limit: 1001 })).toThrow('limit')
    expect(() => queryDatabase(s, s.views[0], { offset: -1 })).toThrow('offset')
    expect(queryDatabase(s, s.views[0], { offset: 99 }).rows).toEqual([])
  })
  it('ties a pair that differs only by case, accent, diacritic or alef form, then orders by id', () => {
    // Base-letter comparison is the rule for a list a person reads, so each pair below ties and the
    // order between its two rows is the id fallback. The ids are set so that the member a variant
    // comparison would put first is the second row: this assertion inverts under variant, which is
    // what makes it a test of the collation rather than of the fallback alone.
    const pairs: Array<[string, string]> = [
      ['Ahmed', 'ahmed'],
      ['e', 'é'],
      ['ب', 'بَ'],
      ['ا', 'أ'],
    ]
    for (const [first, second] of pairs) {
      const s = seed()
      const base = s.rows[0]!
      const rows = [
        { ...base, id: id(11), pageId: id(111), title: second, position: 'V' },
        { ...base, id: id(12), pageId: id(112), title: first, position: 'V' },
      ]
      const state: DatabaseState = { ...s, rows }
      const view = {
        ...s.views[0],
        config: { ...s.views[0].config, sorts: [{ propertyId: id(4), direction: 'asc' as const }] },
      }
      expect(queryDatabase(state, view, { locale: 'ar' }).rows.map((r) => r.id), first).toEqual([
        id(11),
        id(12),
      ])
    }
  })

  it('orders a tied pair by row position before id', () => {
    const s = seed()
    const base = s.rows[0]!
    const rows = [
      { ...base, id: id(11), pageId: id(111), title: 'e', position: 'B' },
      { ...base, id: id(12), pageId: id(112), title: 'é', position: 'A' },
    ]
    const state: DatabaseState = { ...s, rows }
    const view = {
      ...s.views[0],
      config: { ...s.views[0].config, sorts: [{ propertyId: id(4), direction: 'asc' as const }] },
    }
    // The pair ties, so position decides and the earlier position wins even though its id is the
    // later one. Under variant comparison the accent would order the pair and this would flip.
    expect(queryDatabase(state, view, { locale: 'ar' }).rows.map((r) => r.id)).toEqual([
      id(12),
      id(11),
    ])
  })
})
