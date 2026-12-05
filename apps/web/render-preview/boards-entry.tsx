/**
 * Browser harness for /boards.
 *
 * The page is driven against a stub that HOLDS STATE, not one that answers every write with ok:
 * GET /api/tasks returns the current rows, POST appends a new task, PATCH merges by id and 404s for
 * an id it does not have. So a move that lands on the wrong task fails here instead of passing.
 *
 * `window.__boards` exposes the state so a probe can assert "this task is in this column" by reading
 * the same rows the page reads.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import BoardsPage from '../app/boards/page'
import { ensureAllLanes, ensureCatalog } from '@learning-hub/core/i18n'
import {
  describeChip,
  eisenhowerBoardView,
  kanbanBoardView,
  type BoardRuleChip,
} from '@learning-hub/core/boards'

/** Every field `taskItemSchema` requires — `applyChip` re-parses the row at the boundary, so a
 *  row missing one of these throws before the PATCH is sent and the move never leaves the page. */
type Task = {
  id: number
  parentId: number | null
  projectId: number | null
  tagIds: number[]
  title: string
  notes: string | null
  priority: string
  estimateMs: number | null
  timeSpentOnDay: Record<string, number>
  due: string | null
  dueWithTime: boolean
  deadline: string | null
  isDone: boolean
  doneAt: string | null
  wonthado: boolean
  repeatCfgId: number | null
  order: number
  createdAt: string
  updatedAt: string
}

const task = (id: number, title: string, priority: string): Task => ({
  id,
  parentId: null,
  projectId: null,
  tagIds: [],
  title,
  notes: null,
  priority,
  estimateMs: null,
  timeSpentOnDay: {},
  due: null,
  dueWithTime: false,
  deadline: null,
  isDone: false,
  doneAt: null,
  wonthado: false,
  repeatCfgId: null,
  order: id,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
})

/** `?empty=1` starts the stub with no rows, so the empty state is driven rather than described. */
const startEmpty = new URLSearchParams(window.location.search).get('empty') === '1'

const state: { tasks: Task[]; calls: { method: string; url: string; body: unknown }[] } = {
  tasks: startEmpty
    ? []
    : [task(1, 'Fractions worksheet', 'medium'), task(2, 'Read chapter 4', 'high')],
  calls: [],
}

/** Every caption branch, so the probe can print the sentence a person would read. */
const SAMPLES: BoardRuleChip[] = [
  ...kanbanBoardView().columns.map((c) => c.chip),
  ...eisenhowerBoardView().columns.map((c) => c.chip),
  {
    id: 'p:high',
    label: 'High',
    filter: { isDone: false, priority: ['high'] },
    apply: { priority: 'high' },
  },
  {
    id: 'p:overdue',
    label: 'Overdue',
    filter: { isDone: false, overdue: true },
    apply: { dueInDays: 0 },
  },
  {
    id: 'p:week',
    label: 'Due soon',
    filter: { isDone: false, hasDue: true },
    apply: { dueInDays: 7 },
  },
  {
    id: 'p:someday',
    label: 'Someday',
    filter: { isDone: false, hasDue: false },
    apply: { clearDue: true },
  },
  { id: 'p:wontdo', label: "Won't do", filter: { isDone: false, wonthado: true }, apply: {} },
  { id: 'p:multi', label: 'Low or high', filter: { priority: ['low', 'high'] }, apply: {} },
  { id: 'p:proj', label: 'One project', filter: { projectId: 1 }, apply: { projectId: 1 } },
  { id: 'p:tag', label: 'One tag', filter: { tagId: 2 }, apply: { addTagId: 2 } },
  { id: 'p:all', label: 'Everything', filter: {}, apply: {} },
  {
    id: 'p:mixed',
    label: 'Mixed',
    filter: { isDone: false, priority: ['medium'], hasDue: true, overdue: true },
    apply: {},
  },
]
;(window as unknown as { __sentences: string[] }).__sentences = SAMPLES.map((c) => {
  const caption = describeChip(c)
  return `${caption.key} ${JSON.stringify(caption.values)}`
})

;(window as unknown as { __boards: typeof state }).__boards = state

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  if (!url.includes('/api/')) return realFetch(input as RequestInfo, init)
  const body = init?.body ? JSON.parse(String(init.body)) : null
  state.calls.push({ method, url, body })

  if (url.includes('/api/tasks')) {
    if (method === 'GET') return json({ tasks: state.tasks })
    if (method === 'POST') {
      const created = task(
        state.tasks.length + 1,
        String((body as { title?: string })?.title ?? 'Untitled'),
        'none',
      )
      state.tasks.push(created)
      return json({ task: created }, 201)
    }
    if (method === 'PATCH') {
      const id = url.split('/api/tasks/')[1]?.split('?')[0] ?? ''
      const row = state.tasks.find((t) => t.id === Number(id))
      if (!row) return json({ error: 'no such task', id }, 404)
      Object.assign(row, body ?? {}, { updatedAt: new Date().toISOString() })
      return json({ task: row })
    }
  }
  return json({ ok: true })
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const params = new URLSearchParams(window.location.search)
if (params.get('lang') === 'ar') {
  document.documentElement.lang = 'ar'
  // The page reads the stored language setting, not `<html lang>`, so the harness has to store it.
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
}
document.documentElement.dir = params.get('lang') === 'ar' ? 'rtl' : 'ltr'

/**
 * Catalogs before first paint. In the app the English lanes and the Arabic catalog are `import()`
 * chunks, so a page that renders before they land paints keys or English. The harness awaits them,
 * so a frame proves the copy a reader would actually see rather than the fallback.
 */
const boot = async (): Promise<void> => {
  await ensureAllLanes().catch(() => undefined)
  if (params.get('lang') === 'ar') await ensureCatalog('ar').catch(() => undefined)
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <BoardsPage />
    </QueryClientProvider>,
  )
}

void boot()
