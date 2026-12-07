/**
 * Browser harness for the trash view's policy restore (#3811).
 *
 * The real `PageTrash` is mounted inside a QueryClientProvider with a workspace already open
 * (`pages-active-workspace`, which is where the component reads it from), and the two API paths it
 * calls are answered from fixtures: the trash list, and the policy restore itself. The restore's
 * answer is chosen by the shoot, so the three states a person can meet are all photographable:
 * a restore that brought some pages back, a restore that brought none back, and the untouched view.
 *
 * The locale is a stored setting, so the harness sets it and remounts rather than reaching inside.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n'
import { PageTrash } from '../../../src/components/pages/PageTrash'

const WORKSPACE = 'ws-1'

window.localStorage.setItem('pages-active-workspace', WORKSPACE)

const day = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 11, 7, 9, 0, 0)

const entries = [
  {
    rootId: 'p-notes',
    operationId: 'op-1',
    title: 'Biology notes',
    kind: 'page',
    deletedAt: now - 3 * day,
    pageCount: 3,
    daysLeft: 27,
    expired: false,
    restoreTo: 'original',
    missingParentId: null,
  },
  {
    rootId: 'p-field',
    operationId: 'op-2',
    title: 'Field trip plan',
    kind: 'page',
    deletedAt: now - 12 * day,
    pageCount: 1,
    daysLeft: 18,
    expired: false,
    restoreTo: 'top-level',
    missingParentId: null,
  },
  {
    rootId: 'p-old',
    operationId: 'op-3',
    title: 'Old syllabus',
    kind: 'page',
    deletedAt: now - 41 * day,
    pageCount: 1,
    daysLeft: 0,
    expired: true,
    restoreTo: 'parent-missing',
    missingParentId: 'p-parent',
  },
]

const partial = {
  restored: [
    { id: 'p-notes', title: 'Biology notes' },
    { id: 'p-field', title: 'Field trip plan' },
  ],
  notRestored: [
    { id: 'p-old', title: 'Old syllabus', reason: 'older-than-window' },
    { id: 'p-anon', title: 'Shared scratch pad', reason: 'anonymised' },
    { id: 'p-gone', title: 'Missing page', reason: 'not-found' },
  ],
  // What the route sends: the English sentence, the key it also lives under, and the window. The
  // screen renders the key in the reader's language and falls back to the sentence.
  statement:
    'This restores pages deleted in the last 30 days. Decks, cards and notes are not restored: those tables keep no record of when a row was deleted, so there is nothing to measure a window against and nothing to bring back.',
  statementKey: 'ptrash.restore.notCovered',
  windowDays: 30,
}

const refused = {
  restored: [],
  notRestored: [
    { id: 'p-old', title: 'Old syllabus', reason: 'older-than-window' },
    { id: 'p-anon', title: 'Shared scratch pad', reason: 'anonymised' },
    { id: 'p-gone', title: 'Missing page', reason: 'not-found' },
  ],
  statement: partial.statement,
  statementKey: partial.statementKey,
  windowDays: partial.windowDays,
}

let restoreAnswer: 'partial' | 'refused' = 'partial'

const json = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url.includes('/api/pages/trash') && method === 'GET') {
    return json({ entries })
  }
  if (url.includes('/api/deletion-restore') && method === 'POST') {
    return json(restoreAnswer === 'partial' ? partial : refused)
  }
  if (url.includes('/api/pages/')) {
    return json({ ok: true })
  }
  return realFetch(input, init)
}

const host = document.getElementById('root') as HTMLElement
let root: ReturnType<typeof createRoot> | null = null

function mount() {
  const locale = window.localStorage.getItem('language.locale')
  const dir = locale === '"ar"' ? 'rtl' : 'ltr'
  document.documentElement.lang = dir === 'rtl' ? 'ar' : 'en'
  document.documentElement.dir = dir
  document.body.className =
    'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  root = createRoot(host)
  root.render(
    <QueryClientProvider client={client}>
      <PageTrash />
    </QueryClientProvider>,
  )
}

declare global {
  interface Window {
    trashHarness: {
      restore: (answer: 'partial' | 'refused') => void
      locale: (locale: 'en' | 'ar') => Promise<void>
    }
  }
}

window.trashHarness = {
  restore: (answer) => {
    restoreAnswer = answer
  },
  /**
   * Switch the language the way the app does: store the locale, load its catalog chunk (the shell's
   * `LocaleBootstrap` does this in the app; without it the translator falls back to English and an
   * "Arabic" frame is an English one with `dir="rtl"`), then remount.
   */
  locale: async (locale) => {
    window.localStorage.setItem('language.locale', JSON.stringify(locale))
    if (locale !== 'en') await ensureCatalog(locale)
    root?.unmount()
    root = null
    mount()
  },
}

mount()
