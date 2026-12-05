import { queryTimeline, type TimelineWindow } from '@learning-hub/core/databases/timeline'
import { validateView, dbAssert, type ViewConfig } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { getStoredDatabase } from './databases'
/** Read-only draft query, scoped before configuration validation. */
export function queryStoredTimeline(
  id: string,
  workspaceId: string,
  viewId: string,
  config: ViewConfig | undefined,
  window: TimelineWindow,
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db),
    saved = state.views.find((view) => view.id === viewId)
  dbAssert(saved && saved.layout === 'timeline', 'view_not_found', 'Timeline view is unavailable')
  const view = config ? { ...saved, config } : saved
  validateView(state, view)
  return queryTimeline(state, view, window)
}
