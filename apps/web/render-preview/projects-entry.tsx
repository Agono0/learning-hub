/**
 * Browser harness for /tasks/projects (S4 integrator): the failed-load state and the recovered one.
 * `?lang=en|ar&mode=fail|ok`. In fail mode /api/tasks-projects answers 500 until the Try again
 * button is pressed, then answers with two projects, so one page load shows both states.
 * API answers are invented, shaped by the page's own ProjectRow type.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ProjectsPage from '../app/tasks/projects/page'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const mode = params.get('mode') ?? 'ok'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  // English page; the shoot script reports the language.
}

let recovered = mode !== 'fail'
const projects = [
  {
    id: 1,
    title: 'Thesis chapter 3',
    color: 'indigo',
    notes: '',
    backlogFlag: false,
    archivedAt: null,
    createdAt: '2026-12-01',
    updatedAt: '2026-12-01',
  },
  {
    id: 2,
    title: 'Exam prep: organic chemistry',
    color: 'teal',
    notes: '',
    backlogFlag: false,
    archivedAt: null,
    createdAt: '2026-12-01',
    updatedAt: '2026-12-01',
  },
]
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
const realFetch = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  if (url.includes('/api/tasks-projects')) {
    if (!recovered) return json({ error: 'down' }, 500)
    return json({ projects })
  }
  if (url.includes('/api/tasks')) return json({ tasks: [] })
  if (url.includes('/api/')) return json({})
  return realFetch(input, init)
}) as typeof window.fetch
document.addEventListener(
  'click',
  (e) => {
    const t = e.target as HTMLElement
    if (t.closest('[data-testid="load-failure"], button') && mode === 'fail') recovered = true
  },
  true,
)

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
void ensureCatalog(lang).then(() => {
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <div id="screen" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <ProjectsPage />
      </div>
    </QueryClientProvider>,
  )
})
