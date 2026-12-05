import { queryCalendar, type CalendarWindow } from '@learning-hub/core/databases/calendar'
import { validateView, dbAssert, type ViewConfig } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { getStoredDatabase } from './databases'

/** Read-only, bounded foreground query. Scope is checked before draft configuration. */
export function queryStoredCalendar(
  id: string,
  workspaceId: string,
  viewId: string,
  config: ViewConfig | undefined,
  window: CalendarWindow,
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  const saved = state.views.find((v) => v.id === viewId)
  dbAssert(saved && saved.layout === 'calendar', 'view_not_found', 'Calendar view is unavailable')
  const view = config ? { ...saved, config } : saved
  validateView(state, view)
  return queryCalendar(state, view, window)
}
