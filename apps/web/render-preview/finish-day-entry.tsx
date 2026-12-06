/**
 * Harness for `/tasks/finish-day` in Arabic: the page runs its real queries against a mocked
 * transport, so the shot shows the words the lane actually paints - header, the still-open state,
 * and, after the close button is pressed, the two count sentences the plural blocks build.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import FinishDayPage from '../app/tasks/finish-day/page'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'ar'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const tasks = [
  { id: 1, title: 'Finish the reading notes', status: 'open', due: '2026-12-05' },
  { id: 2, title: 'Review the deck', status: 'open', due: '2026-12-05' },
]
const day = new Date().toISOString().slice(0, 10)

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/tasks-finish-day')) {
    return json({
      day,
      completedThatDay: [
        { id: 11, title: 'Read chapter 3' },
        { id: 12, title: 'Write the summary' },
        { id: 13, title: 'Practise the deck' },
      ],
      trackedMs: 5_400_000,
      stillOpenForDay: tasks.map((t) => ({ id: t.id, title: t.title, due: t.due })),
      archive: { archived: [11, 12], promoted: [3], restored: [] },
    })
  }
  if (url.includes('/api/tasks-tags')) return json({ tags: [] })
  if (url.includes('/api/tasks')) return json({ tasks })
  return json({})
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void ensureCatalog(lang).then(() =>
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <FinishDayPage />
    </QueryClientProvider>,
  ),
)
