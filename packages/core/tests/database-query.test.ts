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
  it('sorts text with collation sensitivity base: case and accents tie, ids break the tie (DBS-131, issue #3783)', () => {
    const s = seed()
    const titles = ['B', 'é', 'b', 'e']
    const rows = s.rows.map((r, i) => ({ ...r, title: titles[i], position: 'V' }))
    const state: DatabaseState = { ...s, rows }
    const view = {
      ...s.views[0],
      config: { ...s.views[0].config, sorts: [{ propertyId: id(4), direction: 'asc' as const }] },
    }
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id)
    const eGroup = rows.filter((r) => r.title === 'é' || r.title === 'e').sort(byId)
    const bGroup = rows.filter((r) => r.title === 'B' || r.title === 'b').sort(byId)
    expect(queryDatabase(state, view, { locale: 'en' }).rows.map((r) => r.id)).toEqual(
      [...bGroup, ...eGroup].map((r) => r.id),
    )
  })
  it('uses locale collation and repeatable id fallback for tied positions', () => {
    const s = seed()
    const rows = s.rows.map((r, i) => ({ ...r, title: ['é', 'e', 'ع', 'أ'][i], position: 'V' }))
    const state: DatabaseState = { ...s, rows }
    const view = {
      ...s.views[0],
      config: { ...s.views[0].config, sorts: [{ propertyId: id(4), direction: 'asc' as const }] },
    }
    const expected = [...rows].sort(
      (a, b) =>
        new Intl.Collator('ar', { numeric: true, sensitivity: 'base' }).compare(
          a.title,
          b.title,
        ) || a.id.localeCompare(b.id),
    )
    expect(queryDatabase(state, view, { locale: 'ar' }).rows.map((r) => r.id)).toEqual(
      expected.map((r) => r.id),
    )
  })
})
