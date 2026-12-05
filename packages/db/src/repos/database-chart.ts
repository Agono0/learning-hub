import { queryChart, type ChartWindow } from '@learning-hub/core/databases/chart'
import { validateView, dbAssert, type ViewConfig } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { getStoredDatabase } from './databases'
export function queryStoredChart(
  id: string,
  workspaceId: string,
  viewId: string,
  config: ViewConfig | undefined,
  window: ChartWindow,
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db),
    saved = state.views.find((view) => view.id === viewId)
  dbAssert(saved && saved.layout === 'chart', 'view_not_found', 'Chart view is unavailable')
  const view = config ? { ...saved, config } : saved
  validateView(state, view)
  return queryChart(state, view, window)
}
