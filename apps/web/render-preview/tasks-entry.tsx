/**
 * Harness for `/tasks` in Arabic: the page runs its real queries against a mocked transport, so the
 * shot shows the words the lanes actually paint - header, rows with their badges, a section, the
 * view-options sheet and the archive sheet.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import TasksPage from '../app/tasks/page'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'ar'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('lh:trash', '[]')

const day = new Date().toISOString().slice(0, 10)
const base = {
  estimateMs: null,
  timeSpentOnDay: {},
  due: null,
  deadline: null,
  tagIds: [],
  projectId: null,
  parentId: null,
}
/** `?long=1` swaps task 1's title for the long one #3198 is about: the row must still show all of it
 *  at 360, where a truncated title span reports scrollWidth > clientWidth. */
const LONG = params.get('long') === '1'
const tasks = [
  {
    ...base,
    id: 1,
    title: LONG
      ? 'Finish the reading notes on chapter seven and send them to the study group'
      : 'Finish the reading notes',
    priority: 'high',
    due: day,
    estimateMs: 5_400_000,
    tagIds: [1],
    timeSpentOnDay: { [day]: 1_800_000 },
  },
  {
    ...base,
    id: 2,
    title: 'Review the deck',
    priority: 'medium',
    due: '2020-01-01',
    deadline: day,
  },
  { ...base, id: 3, title: 'Email the tutor', priority: 'none' },
]

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/tasks-tags')) return json({ tags: [{ id: 1, name: 'work', color: null }] })
  if (url.includes('/api/tasks-projects')) return json({ projects: [] })
  if (url.includes('/api/tasks-sections/assignments'))
    return json({ assignments: [{ taskId: 3, sectionId: 1 }] })
  if (url.includes('/api/tasks-sections'))
    return json({ sections: [{ id: 1, name: 'Morning', sortOrder: 0 }] })
  if (/\/api\/tasks-reminders/.test(url))
    return json({
      reminders: [
        {
          id: 1,
          taskId: 1,
          type: 'relative',
          remindAt: null,
          offsetMs: -1_800_000,
          exactAlarm: true,
        },
      ],
    })
  if (/\/api\/tasks\/1\/attachments/.test(url)) return json({ attachments: [] })
  if (/\/api\/tasks\/1(\?|$)/.test(url))
    return json({ task: { ...tasks[0], notes: null, dueWithTime: false } })
  if (url.includes('/api/tasks/archive'))
    return json({
      tasks: [
        {
          task: { id: 9, title: 'Old note', due: null, projectId: null },
          tier: 'young',
          archivedAt: day + 'T10:00:00Z',
        },
      ],
      counts: { young: 1, old: 0, total: 1 },
    })
  if (url.includes('/api/tasks')) return json({ tasks })
  return json({})
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void ensureCatalog(lang).then(() =>
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <TasksPage />
    </QueryClientProvider>,
  ),
)
