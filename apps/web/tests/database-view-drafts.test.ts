import { expect, it } from 'vitest'
import { createDatabase, addProperty, type ViewConfig } from '@learning-hub/core/databases/index'
import {
  readViewDraft,
  viewDraftKey,
  sameConfig,
  draftConflict,
  filterCount,
  replaceFilter,
  moveId,
} from '@/lib/database-view-drafts'
const id = (n: number) => String(n).padStart(26, '0')
const state = addProperty(
  createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Drafts',
    titlePropertyId: id(4),
    viewId: id(5),
  }),
  { id: id(6), name: 'Score', type: 'number' },
)
it('isolates drafts by workspace, collection and view and validates restored payloads', () => {
  const view = state.views[0],
    config: ViewConfig = {
      ...structuredClone(view.config),
      sorts: [{ propertyId: id(6), direction: 'desc' }],
    }
  const raw = JSON.stringify({ version: 1, base: view.config, config, savedAt: 100 })
  expect(readViewDraft(raw, state, view)?.config).toEqual(config)
  expect(
    new Set([
      viewDraftKey(id(2), id(1), id(5)),
      viewDraftKey(id(9), id(1), id(5)),
      viewDraftKey(id(2), id(8), id(5)),
      viewDraftKey(id(2), id(1), id(7)),
    ]).size,
  ).toBe(4)
  expect(readViewDraft('{', state, view)).toBeNull()
  expect(
    readViewDraft(
      JSON.stringify({
        version: 1,
        base: view.config,
        config: { ...config, visiblePropertyIds: [id(99)] },
        savedAt: 100,
      }),
      state,
      view,
    ),
  ).toBeNull()
  expect(
    readViewDraft(
      JSON.stringify({ version: 2, base: view.config, config, savedAt: 100 }),
      state,
      view,
    ),
  ).toBeNull()
})
it('detects external saved updates without overwriting the retained local draft', () => {
  const view = state.views[0],
    local = {
      version: 1 as const,
      base: structuredClone(view.config),
      config: { ...structuredClone(view.config), groupBy: id(4) },
      savedAt: 100,
    }
  expect(draftConflict(local, view.config)).toBe(false)
  const external = { ...view.config, showNewProperties: false }
  expect(draftConflict(local, external)).toBe(true)
  expect(local.config.groupBy).toBe(id(4))
  expect(sameConfig(local.base, view.config)).toBe(true)
})
it('edits nested clauses immutably and removes empty groups', () => {
  const root = {
    op: 'and' as const,
    items: [
      { propertyId: id(4), operator: 'not_empty' as const },
      { op: 'or' as const, items: [{ propertyId: id(6), operator: 'gt' as const, value: 4 }] },
    ],
  }
  const changed = replaceFilter(root, [1, 0], { propertyId: id(6), operator: 'gte', value: 0 })
  expect(filterCount(changed)).toBe(2)
  expect(root.items[1]).toEqual({
    op: 'or',
    items: [{ propertyId: id(6), operator: 'gt', value: 4 }],
  })
  expect(replaceFilter(root, [1, 0], null).items).toHaveLength(1)
  expect(moveId(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
  expect(moveId(['a'], 'a', -1)).toEqual(['a'])
})

it('validates calendar setup/mode in local drafts and retains the saved base separately', () => {
  const calendarState = addProperty(state, { id: id(7), name: 'When', type: 'date' })
  const view = { ...calendarState.views[0], layout: 'calendar' as const }
  const config: ViewConfig = { ...view.config, calendar: { datePropertyId: id(7), mode: 'agenda' } }
  const raw = JSON.stringify({ version: 1, base: view.config, config, savedAt: 100 })
  expect(readViewDraft(raw, calendarState, view)?.config.calendar?.mode).toBe('agenda')
  expect(readViewDraft(raw, calendarState, view)?.base.calendar).toBeUndefined()
  expect(
    readViewDraft(
      JSON.stringify({
        version: 1,
        base: view.config,
        config: { ...config, calendar: { datePropertyId: id(6), mode: 'month' } },
        savedAt: 100,
      }),
      calendarState,
      view,
    ),
  ).toBeNull()
})

it('retains timeline settings only in a validated device-local draft', () => {
  const next = addProperty(state, { id: id(7), name: 'When', type: 'date' })
  const view = { ...next.views[0], layout: 'timeline' as const }
  const config = {
    ...view.config,
    timeline: { datePropertyId: id(7), zoom: 'quarter' as const, showToday: false },
  }
  const raw = JSON.stringify({ version: 1, base: view.config, config, savedAt: 100 })
  expect(readViewDraft(raw, next, view)?.config.timeline?.zoom).toBe('quarter')
  expect(readViewDraft(raw, next, view)?.base.timeline).toBeUndefined()
  expect(
    readViewDraft(
      JSON.stringify({
        version: 1,
        base: view.config,
        config: { ...config, timeline: { ...config.timeline, datePropertyId: id(6) } },
        savedAt: 100,
      }),
      next,
      view,
    ),
  ).toBeNull()
})

it('restores valid chart drafts and rejects nonnumeric metric pointers', () => {
  const chart = {
      chartType: 'number' as const,
      aggregation: 'sum' as const,
      groupPropertyId: null,
      metricPropertyId: id(6),
      dateGranularity: 'month' as const,
    },
    view = {
      ...state.views[0],
      layout: 'chart' as const,
      config: { ...state.views[0].config, chart },
    },
    config = { ...view.config, chart: { ...chart, aggregation: 'average' as const } }
  expect(
    readViewDraft(
      JSON.stringify({ version: 1, base: view.config, config, savedAt: 1 }),
      state,
      view,
    )?.config.chart?.aggregation,
  ).toBe('average')
  expect(
    readViewDraft(
      JSON.stringify({
        version: 1,
        base: view.config,
        config: { ...config, chart: { ...chart, metricPropertyId: id(4) } },
        savedAt: 1,
      }),
      state,
      view,
    ),
  ).toBeNull()
})

it('restores table/list drafts and rejects invalid presentation while retaining base', () => {
  for (const layout of ['table', 'list'] as const) {
    const view = { ...state.views[0], layout },
      config: ViewConfig = {
        ...view.config,
        table: {
          columnWidths: { [id(4)]: 600 },
          pinnedPropertyIds: [id(6)],
          rowHeight: 'tall',
          wrapCells: true,
        },
        list: { showPropertyIds: [id(6)], density: 'compact' },
      }
    const saved = readViewDraft(
      JSON.stringify({ version: 1, base: view.config, config, savedAt: 100 }),
      state,
      view,
    )
    expect(saved?.config).toEqual(config)
    expect(saved?.base.table).toBeUndefined()
    expect(
      readViewDraft(
        JSON.stringify({
          version: 1,
          base: view.config,
          config: { ...config, table: { ...config.table, columnWidths: { [id(4)]: 601 } } },
          savedAt: 100,
        }),
        state,
        view,
      ),
    ).toBeNull()
  }
})
