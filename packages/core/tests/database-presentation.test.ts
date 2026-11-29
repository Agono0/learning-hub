import { expect, it } from 'vitest'
import {
  createDatabase,
  addProperty,
  convertView,
  putView,
  duplicateView,
  trashProperty,
  defaultTablePresentation,
  presentationColumns,
  presentationWindow,
  presentationRowHeight,
  validateView,
} from '../src/databases/index'
const id = (n: number) => String(n).padStart(26, '0')
const seed = () =>
  [6, 7, 8, 9].reduce(
    (s, n) => addProperty(s, { id: id(n), name: 'Field ' + n, type: 'text' }),
    createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'Presentation',
      titlePropertyId: id(4),
      viewId: id(5),
    }),
  )
it('provides legacy defaults and bounded exact window math at every height', () => {
  for (const rowHeight of ['compact', 'default', 'tall'] as const) {
    const settings = { ...defaultTablePresentation(), rowHeight },
      height = presentationRowHeight(settings)
    expect(presentationWindow(100, 0, settings)).toEqual({
      height,
      start: 0,
      end: 10,
      before: 0,
      after: 90 * height,
    })
    expect(presentationWindow(100, 50 * height, settings)).toEqual({
      height,
      start: 48,
      end: 58,
      before: 48 * height,
      after: 42 * height,
    })
    expect(presentationWindow(0, 0, settings)).toEqual({
      height,
      start: 0,
      end: 0,
      before: 0,
      after: 0,
    })
    expect(presentationWindow(100, 1e8, settings).after).toBe(0)
  }
  expect(presentationRowHeight({ ...defaultTablePresentation(), wrapCells: true })).toBe(224)
  expect(presentationColumns(seed(), seed().views[0].config)[0].property.type).toBe('title')
})
it('validates widths pins visible title and strict list configuration', () => {
  const s = seed(),
    v = s.views[0],
    table = defaultTablePresentation()
  for (const patch of [
    { columnWidths: { [id(6)]: 59 } },
    { columnWidths: { [id(6)]: 601 } },
    { columnWidths: { [id(6)]: 100.1 } },
    { columnWidths: { [id(99)]: 100 } },
    { pinnedPropertyIds: [id(6), id(7), id(8)] },
    { pinnedPropertyIds: [id(6), id(6)] },
    { pinnedPropertyIds: [id(4)] },
    { wrapCells: true },
    { rowHeight: 'auto' },
    { extra: true },
  ])
    expect(() =>
      validateView(s, { ...v, config: { ...v.config, table: { ...table, ...patch } } } as never),
    ).toThrow()
  for (const list of [
    { showPropertyIds: [id(6), id(7), id(8), id(9)], density: 'default' },
    { showPropertyIds: [id(4)], density: 'default' },
    { showPropertyIds: [id(6), id(6)], density: 'compact' },
    { showPropertyIds: [id(99)], density: 'compact' },
  ])
    expect(() =>
      validateView(s, { ...v, layout: 'list', config: { ...v.config, list } } as never),
    ).toThrow()
  for (const width of [60, 600])
    expect(() =>
      validateView(s, {
        ...v,
        config: {
          ...v.config,
          table: { ...table, columnWidths: { [id(6)]: width }, pinnedPropertyIds: [id(6)] },
        },
      }),
    ).not.toThrow()
  expect(() =>
    validateView(s, { ...v, config: { ...v.config, visiblePropertyIds: [id(6)] } }),
  ).toThrow('Title')
  expect(() =>
    validateView(s, {
      ...v,
      config: {
        ...v.config,
        visiblePropertyIds: [id(4)],
        table: { ...table, pinnedPropertyIds: [id(6)] },
      },
    }),
  ).toThrow('visible')
  for (const showPropertyIds of [[], [id(6), id(7), id(8)]])
    expect(() =>
      validateView(s, {
        ...v,
        layout: 'list',
        config: { ...v.config, list: { showPropertyIds, density: 'compact' } },
      }),
    ).not.toThrow()
})
it('uses leading logical pin offsets and immutable duplicate/conversion data', () => {
  let s = seed()
  s = putView(s, {
    ...s.views[0],
    config: {
      ...s.views[0].config,
      table: {
        ...defaultTablePresentation(),
        columnWidths: { [id(4)]: 60, [id(7)]: 100 },
        pinnedPropertyIds: [id(7), id(6)],
      },
    },
  })
  const cols = presentationColumns(s, s.views[0].config)
  expect(cols.map((c) => c.property.id)).toEqual([id(4), id(7), id(6), id(8), id(9)])
  expect(cols.slice(0, 3).map((c) => c.offset)).toEqual([0, 60, 160])
  s = convertView(s, id(5), 'list')
  expect(s.views[0].config.list?.showPropertyIds).toHaveLength(2)
  const d = duplicateView(s, id(5), id(10))
  d.views[1].config.table!.columnWidths[id(4)] = 400
  d.views[1].config.list!.showPropertyIds = []
  expect(s.views[0].config.table?.columnWidths[id(4)]).toBe(60)
  expect(s.views[0].config.list?.showPropertyIds).toHaveLength(2)
  expect(convertView(s, id(5), 'table').views[0].config.list).toEqual(s.views[0].config.list)
  const cleaned = trashProperty(s, id(6), 1)
  expect(cleaned.views[0].config.table?.pinnedPropertyIds).not.toContain(id(6))
  expect(cleaned.views[0].config.list?.showPropertyIds).not.toContain(id(6))
})
