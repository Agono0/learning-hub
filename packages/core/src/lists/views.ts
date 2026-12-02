/**
 * List views (spec 18/50 RLE-007).
 *
 * A view is a saved filter and a sort: by list, by course, or by due day. Saving one is what makes a reader's habit
 * survive a reload, and the empty state says which view is empty rather than showing a blank page. Counts belong to
 * the view, so a saved filter tells the reader how many readings it holds before they open it.
 */

import type { ReadingList } from './create'
import { dueFor, type DueEntry } from './due'

export type ViewKind = 'list' | 'course' | 'due'
export type SortKey = 'listOrder' | 'title' | 'dueDate'

export interface ListView {
  id: string
  name: string
  kind: ViewKind
  /** A list id, a course id, or a day key window, depending on the kind. */
  value: string | null
  sort: SortKey
}

export interface ViewRow {
  listId: string
  listTitle: string
  docId: string
  dayKey: string | null
}

export function saveView(views: readonly ListView[], view: ListView): ListView[] {
  return views.some((item) => item.id === view.id)
    ? views.map((item) => (item.id === view.id ? view : item))
    : [...views, view]
}

export function applyView(
  lists: readonly ReadingList[],
  view: ListView,
  due: readonly DueEntry[] = [],
): ViewRow[] {
  const rows: ViewRow[] = []
  for (const list of lists) {
    if (view.kind === 'list' && view.value !== null && list.id !== view.value) continue
    for (const item of list.items) {
      rows.push({
        listId: list.id,
        listTitle: list.title,
        docId: item.docId,
        dayKey: dueFor(due, list.id, item.docId),
      })
    }
  }
  const filtered =
    view.kind === 'due' && view.value !== null
      ? rows.filter((row) => row.dayKey === view.value)
      : rows
  const sorted = [...filtered]
  if (view.sort === 'title') sorted.sort((a, b) => a.listTitle.localeCompare(b.listTitle))
  if (view.sort === 'dueDate') {
    sorted.sort((a, b) => {
      if (a.dayKey === b.dayKey) return 0
      if (a.dayKey === null) return 1
      if (b.dayKey === null) return -1
      return a.dayKey < b.dayKey ? -1 : 1
    })
  }
  return sorted
}

export function viewCounts(
  lists: readonly ReadingList[],
  views: readonly ListView[],
  due: readonly DueEntry[] = [],
): Array<{ id: string; count: number }> {
  return views.map((view) => ({ id: view.id, count: applyView(lists, view, due).length }))
}

export function emptyStateKey(view: ListView): { key: string; name: string } {
  return { key: `l6.lists.empty.${view.kind}`, name: view.name }
}

export type ListAction = 'open' | 'next' | 'previous' | 'none'

export function keyboardAction(key: string): ListAction {
  if (key === 'Enter' || key === ' ') return 'open'
  if (key === 'ArrowDown' || key === 'j') return 'next'
  if (key === 'ArrowUp' || key === 'k') return 'previous'
  return 'none'
}
