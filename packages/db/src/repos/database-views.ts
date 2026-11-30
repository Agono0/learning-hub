import { newBlockId } from '@learning-hub/core/blocks/index'
import { between } from '@learning-hub/core/blocks/order'
import {
  putView,
  defaultListPresentation,
  defaultTablePresentation,
  defaultViewConfig,
  deleteView,
  duplicateView,
  convertView,
  dbAssert,
  type DatabaseView,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../index'
import { mutateStoredDatabase } from './databases'
export type StoredViewAction =
  | { action: 'add'; name: string; layout: DatabaseView['layout']; groupBy?: string }
  | { action: 'update'; view: DatabaseView }
  | { action: 'duplicate' | 'delete' | 'default'; id: string }
  | { action: 'convert'; id: string; layout: DatabaseView['layout']; groupBy?: string }
export function changeStoredView(
  id: string,
  workspaceId: string,
  input: StoredViewAction,
  db: LearningHubDB = getDb(),
) {
  return mutateStoredDatabase(
    id,
    workspaceId,
    (state) => {
      switch (input.action) {
        case 'add': {
          const view: DatabaseView = {
            id: newBlockId(),
            name: input.name,
            layout: input.layout,
            position: between(
              [...state.views].sort((a, b) => (a.position < b.position ? -1 : 1)).at(-1)!.position,
              null,
            ),
            config: {
              ...defaultViewConfig(
                state.properties.filter((p) => p.deletedAt === null).map((p) => p.id),
              ),
              groupBy: input.groupBy ?? null,
              ...(input.layout === 'list' ? { list: defaultListPresentation(state) } : {}),
              ...(input.layout === 'table' ? { table: defaultTablePresentation() } : {}),
              ...(input.layout === 'timeline'
                ? { timeline: { datePropertyId: null, zoom: 'week' as const, showToday: true } }
                : {}),
              ...(input.layout === 'chart'
                ? {
                    chart: {
                      chartType: 'bar' as const,
                      groupPropertyId: null,
                      metricPropertyId: null,
                      aggregation: 'count' as const,
                      dateGranularity: 'month' as const,
                    },
                  }
                : {}),
              ...(input.layout === 'calendar'
                ? { calendar: { datePropertyId: null, mode: 'month' as const } }
                : {}),
            },
          }
          return putView(state, view)
        }
        case 'update':
          dbAssert(
            state.views.some((v) => v.id === input.view.id),
            'view_not_found',
            'View is unavailable',
          )
          return putView(state, input.view)
        case 'duplicate':
          return duplicateView(state, input.id, newBlockId())
        case 'delete':
          return deleteView(state, input.id)
        case 'convert':
          return convertView(state, input.id, input.layout, input.groupBy)
        case 'default':
          dbAssert(
            state.views.some((v) => v.id === input.id),
            'view_not_found',
            'View is unavailable',
          )
          return { ...state, defaultViewId: input.id }
      }
    },
    db,
  )
}
