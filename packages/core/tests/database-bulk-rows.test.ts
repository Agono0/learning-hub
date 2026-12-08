import { exportDatabaseCsv } from '../src/databases/csv-export'
import { exportDatabaseMarkdown } from '../src/databases/markdown-export'
import { expect, it } from 'vitest'
import { newBlockId } from '../src/blocks/ids'
import { createDatabase, addRow, addProperty, setRowDeleted } from '../src/databases/operations'
import { createPage, patchPage, trashPage, type Page } from '../src/pages/index'
import { planBulkRows, planBulkUndo, bulkCellValue } from '../src/databases/bulk-rows'
import { DATABASE_LIMITS } from '../src/databases/types'
import { DATABASE_REFUSAL_KEYS } from '../src/databases/refusals'
function fixture() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Bulk',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'N', type: 'number' })
  const root = createPage(
    new Map(),
    { workspaceId: state.workspaceId, id: state.pageId, title: 'Bulk' },
    1,
  ).changed[0]
  let pages = new Map<string, Page>([[root.id, root]])
  for (const title of ['One', 'Two', 'Three']) {
    const change = createPage(
      pages,
      { workspaceId: state.workspaceId, parentId: root.id, kind: 'row', title },
      2,
    )
    const p = change.changed[0]
    pages = change.pages
    state = addRow(
      state,
      { id: newBlockId(), pageId: p.id, title, values: { [state.properties[1].id]: 1 } },
      2,
    )
  }
  return { state, pages }
}
it('applies only snapshot ids and reports locked or missing rows without silently widening', () => {
  const { state, pages } = fixture(),
    locked = state.rows[1]
  pages.set(locked.pageId, { ...pages.get(locked.pageId)!, locked: true })
  const ids = [state.rows[0].id, locked.id, newBlockId()]
  const plan = planBulkRows(
    state,
    pages,
    {
      rowIds: ids,
      change: { kind: 'cell', propertyId: state.properties[1].id, mode: 'set', value: 7 },
    },
    3,
  )
  expect(plan.succeeded).toEqual([ids[0]])
  expect(plan.refused.map((r) => r.code)).toEqual(['locked', 'row_not_found'])
  expect(plan.patches[0].cell?.after).toBe(7)
  expect(plan.patches).toHaveLength(1)
})
it('validates mode families and computed exclusion, clearing never writes zero', () => {
  const { state } = fixture(),
    number = state.properties[1]
  expect(
    bulkCellValue(number, 1, { kind: 'cell', propertyId: number.id, mode: 'clear' }),
  ).toBeNull()
  expect(() =>
    bulkCellValue(number, 1, { kind: 'cell', propertyId: number.id, mode: 'add', value: ['x'] }),
  ).toThrow()
  const multi = {
    ...number,
    type: 'multi_select' as const,
    config: {
      options: [
        { id: 'x', label: 'X', color: 'blue' },
        { id: 'y', label: 'Y', color: 'green' },
      ],
    },
  }
  expect(
    bulkCellValue(multi, ['x'], { kind: 'cell', propertyId: multi.id, mode: 'add', value: ['y'] }),
  ).toEqual(['x', 'y'])
  expect(
    bulkCellValue(multi, ['x'], {
      kind: 'cell',
      propertyId: multi.id,
      mode: 'remove',
      value: ['x'],
    }),
  ).toEqual([])
  expect(() =>
    bulkCellValue({ ...number, type: 'created_time' }, 1, {
      kind: 'cell',
      propertyId: number.id,
      mode: 'set',
      value: 3,
    }),
  ).toThrow()
})
it('trash keeps deletion operation identity and undo refuses a later subtree change', () => {
  const { state, pages } = fixture(),
    row = state.rows[0]
  const input = { rowIds: [row.id], change: { kind: 'trash' } } as const
  const plan = planBulkRows(state, pages, { ...input, rowIds: [...input.rowIds] }, 3)
  const after = new Map(pages)
  for (const p of plan.patches[0].afterPages) after.set(p.id, p)
  const deletedState = {
    ...state,
    rows: state.rows.map((r) => (r.id === row.id ? { ...r, deletedAt: 3, updatedAt: 3 } : r)),
  }
  const undo = planBulkUndo(
    deletedState,
    after,
    { input: { ...input, rowIds: [...input.rowIds] }, patches: plan.patches },
    4,
  )
  expect(undo.succeeded).toEqual([row.id])
  expect(undo.patches[0].afterPages[0].deletedAt).toBeNull()
  after.set(row.pageId, { ...after.get(row.pageId)!, updatedAt: 5 })
  expect(
    planBulkUndo(
      deletedState,
      after,
      { input: { ...input, rowIds: [...input.rowIds] }, patches: plan.patches },
      6,
    ).refused[0].code,
  ).toBe('undo_conflict')
})
it('selection cap and unique ids are enforced before planning', () => {
  const { state, pages } = fixture()
  expect(() =>
    planBulkRows(
      state,
      pages,
      { rowIds: Array.from({ length: 101 }, () => newBlockId()), change: { kind: 'trash' } },
      3,
    ),
  ).toThrow()
  expect(() =>
    planBulkRows(
      state,
      pages,
      { rowIds: [state.rows[0].id, state.rows[0].id], change: { kind: 'trash' } },
      3,
    ),
  ).toThrow()
  const input = {
    rowIds: [state.rows[0].id],
    change: { kind: 'cell', propertyId: state.properties[1].id, mode: 'set', value: 2 },
  } as const
  const a = planBulkRows(state, pages, { ...input, rowIds: [...input.rowIds] }, 3),
    b = planBulkRows(state, pages, { ...input, rowIds: [...input.rowIds] }, 9)
  expect(a.fingerprint).toBe(b.fingerprint)
  const changed = patchPage(pages, state.rows[0].pageId, state.workspaceId, { title: 'Later' }, 10)
  expect(
    planBulkRows(state, changed.pages, { ...input, rowIds: [...input.rowIds] }, 11).fingerprint,
  ).not.toBe(a.fingerprint)
})

it('undo of a restore refuses to trash a newly created live descendant', () => {
  const { state, pages } = fixture(),
    row = state.rows[0]
  const trash = planBulkRows(state, pages, { rowIds: [row.id], change: { kind: 'trash' } }, 3)
  const deletedPages = new Map(pages)
  for (const p of trash.patches[0].afterPages) deletedPages.set(p.id, p)
  const deletedState = {
    ...state,
    rows: state.rows.map((r) => (r.id === row.id ? { ...r, deletedAt: 3 } : r)),
  }
  const input = { rowIds: [row.id], change: { kind: 'restore' as const } }
  const restored = planBulkRows(deletedState, deletedPages, input, 4)
  const livePages = new Map(deletedPages)
  for (const p of restored.patches[0].afterPages) livePages.set(p.id, p)
  const child = createPage(
    livePages,
    { workspaceId: state.workspaceId, parentId: row.pageId, title: 'Later child' },
    5,
  )
  const undo = planBulkUndo(state, child.pages, { input, patches: restored.patches }, 6)
  expect(undo.succeeded).toEqual([])
  expect(undo.refused[0].code).toBe('undo_conflict')
  expect(child.pages.get(child.changed[0].id)?.deletedAt).toBeNull()
})
it('exports exactly the selected snapshot even when saved filters hide it', () => {
  const { state } = fixture()
  const view = structuredClone(state.views[0])
  view.config.visiblePropertyIds = [state.properties[0].id, state.properties[1].id]
  view.config.filter = {
    op: 'and',
    items: [{ propertyId: state.properties[0].id, operator: 'contains', value: 'Missing' }],
  }
  const ids = [state.rows[0].id]
  const csv = exportDatabaseCsv(state, view, 'en', 'Group', ids)
  expect(csv).toContain('One,1')
  expect(csv).not.toContain('Two')
  expect(exportDatabaseMarkdown(state, view, 'en', ids)).toContain('| One | 1 |')
  expect(() => exportDatabaseCsv(state, view, 'en', 'Group', [newBlockId()])).toThrow('unavailable')
  expect(() => exportDatabaseCsv(state, view, 'en', 'Group', [...ids, ...ids])).toThrow('unique')
})

it('re-checks the row limit on a bulk restore, counting the rows the batch already brought back (rule 6)', () => {
  const { state: base, pages: basePages } = fixture()
  const trashed = base.rows.map((r) => r.id)
  let state = base
  let pages = basePages
  for (const row of base.rows) {
    state = setRowDeleted(state, row.id, true, 3)
    const change = trashPage(pages, row.pageId, state.workspaceId, 3)
    pages = change.pages
  }
  const live = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `live-${i}`,
      pageId: `live-page-${i}`,
      title: '',
      values: {},
      position: `a${i}`,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null as number | null,
    }))
  // One place left: the first trashed row comes back and the other two are refused, so the batch
  // cannot walk past the limit by counting the database once.
  const onePlace = { ...state, rows: [...state.rows, ...live(DATABASE_LIMITS.rows - 1)] }
  const some = planBulkRows(onePlace, pages, { rowIds: trashed, change: { kind: 'restore' } }, 4)
  expect(some.succeeded).toEqual([trashed[0]])
  expect(some.refused.map((r) => r.code)).toEqual(['row_limit', 'row_limit'])
  // At the limit: nothing comes back, and every row is reported instead of the batch stopping.
  const full = { ...state, rows: [...state.rows, ...live(DATABASE_LIMITS.rows)] }
  const none = planBulkRows(full, pages, { rowIds: trashed, change: { kind: 'restore' } }, 4)
  expect(none.succeeded).toEqual([])
  expect(none.refused.map((r) => r.code)).toEqual(['row_limit', 'row_limit', 'row_limit'])
})

it('carries the catalog key of a refusal a person reads, and leaves it out when there is none', () => {
  const { state, pages } = fixture()
  const keyed = addProperty(state, { id: newBlockId(), name: 'When', type: 'date' })
  const when = keyed.properties[keyed.properties.length - 1]
  const refused = planBulkRows(
    keyed,
    pages,
    {
      rowIds: [keyed.rows[0].id],
      change: {
        kind: 'cell',
        propertyId: when.id,
        mode: 'set',
        value: { start: '2026-02-02', end: '2026-01-01', hasTime: false },
      },
    },
    4,
  ).refused
  expect(refused.map((r) => r.code)).toEqual(['invalid_value'])
  expect(refused[0].messageKey).toBe(DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart)
  // A refusal with no key answers with the code and the message alone, so the field is absent
  // rather than present and empty.
  const number = state.properties[1]
  const plain = planBulkRows(
    state,
    pages,
    {
      rowIds: [state.rows[0].id],
      change: { kind: 'cell', propertyId: number.id, mode: 'set', value: 'seven' },
    },
    4,
  ).refused
  expect(plain[0].code).toBe('invalid_value')
  expect(plain[0]).not.toHaveProperty('messageKey')
})
