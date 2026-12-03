/**
 * Published databases (spec 14.4 SIT-003).
 *
 * Pins the disclosure rules: the view's filter decides the rows before anything leaves, an
 * unticked column is absent from the payload, search matches published columns only, a formula
 * publishes its computed value, and a view over the row cap is paginated with the cap stated.
 */
import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  putView,
  type DatabaseState,
} from '../src/databases/index'
import {
  assertPublishableDatabase,
  buildPublishedTable,
  publishedColumns,
  SITE_DATABASE_LIMITS,
  siteDatabaseWarnings,
} from '../src/sites/databases'
import { SiteError } from '../src/sites/errors'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Reading list',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Pages', type: 'number' })
  s = addProperty(s, {
    id: id(7),
    name: 'Shelf',
    type: 'select',
    config: {
      options: [
        { id: 'pub', label: 'Public', color: 'blue' },
        { id: 'priv', label: 'Private', color: 'red' },
      ],
    },
  })
  s = addProperty(s, { id: id(8), name: 'Secret', type: 'text' })
  for (let n = 10; n < 15; n++)
    s = addRow(
      s,
      {
        id: id(n),
        pageId: id(n + 100),
        title: n === 10 ? 'كتاب' : `Book ${n}`,
        values: { [id(6)]: n, [id(7)]: n === 12 ? 'priv' : 'pub', [id(8)]: `hidden-${n}` },
      },
      1,
    )
  return s
}

const ticked = [id(4), id(6), id(7)]

describe('SIT-003 published columns', () => {
  it('keeps only the ticked columns, in the database order, and lists missing ids', () => {
    const s = seed()
    const { columns, missing } = publishedColumns(s, [id(7), id(4), 'gone'])
    expect(columns.map((p) => p.id)).toEqual([id(4), id(7)])
    expect(missing).toEqual(['gone'])
  })

  it('refuses a publish with no ticked columns or an unknown column', () => {
    const s = seed()
    expect(() =>
      assertPublishableDatabase(s, { databaseId: id(1), viewId: id(5), columns: [] }),
    ).toThrow(SiteError)
    expect(() =>
      assertPublishableDatabase(s, { databaseId: id(1), viewId: id(5), columns: ['gone'] }),
    ).toThrow(SiteError)
  })

  it('refuses a view that is not in the database', () => {
    const s = seed()
    expect(() =>
      buildPublishedTable(s, { databaseId: id(1), viewId: 'nope', columns: ticked }),
    ).toThrow(SiteError)
  })
})

describe('SIT-003 published table', () => {
  it('never sends an unticked column, not even empty', () => {
    const s = seed()
    const table = buildPublishedTable(s, { databaseId: id(1), viewId: id(5), columns: ticked })
    expect(table.columns.map((c) => c.name)).toEqual(['Title', 'Pages', 'Shelf'])
    expect(JSON.stringify(table.rows)).not.toContain('hidden-')
  })

  it('applies the view filter, so hidden rows are gone and never counted', () => {
    const s = seed()
    const filtered = putView(s, {
      ...s.views[0]!,
      config: {
        ...s.views[0]!.config,
        filter: { op: 'and', items: [{ propertyId: id(7), operator: 'eq', value: 'pub' }] },
      },
    })
    const table = buildPublishedTable(filtered, {
      databaseId: id(1),
      viewId: id(5),
      columns: ticked,
    })
    // Row 12 is on the private shelf: the filter hides it and the total says 4, never 5.
    expect(table.total).toBe(4)
    expect(table.rows.every((r) => !r.includes('Private'))).toBe(true)
  })

  it('searches published columns only', () => {
    const s = seed()
    const config = { databaseId: id(1), viewId: id(5), columns: ticked }
    // "hidden-11" lives in the unticked Secret column: a search for it matches nothing.
    expect(buildPublishedTable(s, config, { search: 'hidden-11' }).total).toBe(0)
    expect(buildPublishedTable(s, config, { search: 'Book 11' }).total).toBe(1)
    // Arabic titles match as themselves.
    expect(buildPublishedTable(s, config, { search: 'كتاب' }).total).toBe(1)
  })

  it('publishes a select as its label and a formula as its computed value', () => {
    let s = seed()
    s = addProperty(s, {
      id: id(9),
      name: 'Double',
      type: 'formula',
      config: { formula: `prop("Pages") * 2` },
    })
    const table = buildPublishedTable(s, {
      databaseId: id(1),
      viewId: id(5),
      columns: [id(6), id(7), id(9)],
    })
    expect(table.rows[0]).toEqual(['10', 'Public', '20'])
  })

  it('caps a large view at the row limit and paginates inside it', () => {
    let s = createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'Big',
      titlePropertyId: id(4),
      viewId: id(5),
    })
    for (let n = 10; n < 130; n++)
      s = addRow(s, { id: id(n), pageId: id(n + 1000), title: `Row ${n}`, values: {} }, 1)
    const first = buildPublishedTable(s, {
      databaseId: id(1),
      viewId: id(5),
      columns: [id(4)],
      maxRows: 50,
    })
    expect(first.total).toBe(50)
    expect(first.capped).toBe(true)
    expect(first.rows).toHaveLength(SITE_DATABASE_LIMITS.pageSize > 50 ? 50 : first.rows.length)
    expect(first.rows).toHaveLength(50)
    const second = buildPublishedTable(
      s,
      { databaseId: id(1), viewId: id(5), columns: [id(4)], maxRows: 50 },
      { offset: 40 },
    )
    expect(second.rows).toHaveLength(10)
    expect(second.nextOffset).toBeNull()
  })

  it('refuses a row cap above the published limit', () => {
    const s = seed()
    expect(() =>
      assertPublishableDatabase(s, {
        databaseId: id(1),
        viewId: id(5),
        columns: ticked,
        maxRows: SITE_DATABASE_LIMITS.maxRows + 1,
      }),
    ).toThrow(SiteError)
  })

  it('warns the sheet about a missing view or column without failing the read', () => {
    const s = seed()
    expect(
      siteDatabaseWarnings(s, { databaseId: id(1), viewId: 'gone', columns: ['also-gone'] }),
    ).toEqual([
      { code: 'view_missing' },
      { code: 'column_missing', detail: 'also-gone' },
      { code: 'no_columns' },
    ])
  })
})
