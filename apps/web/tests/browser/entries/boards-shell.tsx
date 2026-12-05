/**
 * The /boards page for scripts/browser-render.mjs, mounted as the page itself with the app's own
 * API surface stubbed at the transport seam.
 *
 * Why a stub and not the real handlers: the harness serves a static bundle from a bare origin, so
 * there is no Next server behind it. `apiGet`/`apiSend` both end in `fetch`, so answering `fetch`
 * keeps every other layer real - the react-query queries, the board engine in
 * `@learning-hub/core/boards`, the chips, the empty states, the controls. What the screenshot shows
 * is the page a person gets; what it cannot show is the database behind it.
 *
 * The stub records every call so a step can assert that a press reached the API with the fields the
 * page claims to send (a task created with its title, a move that PATCHes the chip's patch).
 */
import './browser-env'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { TaskItem } from '@learning-hub/core/tasks'
import BoardsPage from '../../../app/boards/page'

const STAMP = '2026-12-05T02:00:00.000Z'

interface StubCall {
  method: string
  path: string
  body: unknown
}

interface StubState {
  tasks: TaskItem[]
  calls: StubCall[]
  nextId: number
}

const state: StubState = { tasks: [], calls: [], nextId: 1 }

/** A task row with every field the model requires, so nothing reads as `undefined`. */
function taskRow(id: number, title: string, over: Partial<TaskItem> = {}): TaskItem {
  return {
    id,
    parentId: null,
    projectId: null,
    tagIds: [],
    title,
    notes: null,
    priority: 'none',
    estimateMs: null,
    timeSpentOnDay: {},
    due: null,
    dueWithTime: false,
    deadline: null,
    isDone: false,
    doneAt: null,
    wonthado: false,
    repeatCfgId: null,
    order: 0,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...over,
  }
}

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const realFetch = window.fetch.bind(window)

window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const url = new URL(raw, window.location.origin)
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
  state.calls.push({ method, path: url.pathname, body })

  if (method === 'GET' && url.pathname === '/api/tasks') return reply({ tasks: state.tasks })
  if (method === 'GET' && url.pathname === '/api/tasks-tags') return reply({ tags: [] })
  if (method === 'GET' && url.pathname === '/api/tasks-projects') return reply({ projects: [] })

  // The capture form creates the tag it was told to use before it creates the task (SP parity:
  // unknown #tag names are made on submit), so the stub answers those two the same way.
  if (method === 'POST' && url.pathname === '/api/tasks-tags') {
    const input = body as { name: string }
    return reply({ tag: { id: state.nextId++, name: input.name, color: null } }, 201)
  }
  if (method === 'POST' && url.pathname === '/api/tasks-projects') {
    const input = body as { title: string }
    return reply({ project: { id: state.nextId++, title: input.title, color: null } }, 201)
  }

  if (method === 'POST' && url.pathname === '/api/tasks') {
    const input = body as Partial<TaskItem> & { title: string }
    const task = taskRow(state.nextId++, input.title, {
      priority: input.priority ?? 'none',
      due: input.due ?? null,
      deadline: input.deadline ?? null,
      estimateMs: input.estimateMs ?? null,
    })
    state.tasks = [...state.tasks, task]
    return reply({ task }, 201)
  }

  if (method === 'PATCH' && url.pathname.startsWith('/api/tasks/')) {
    const id = Number(url.pathname.slice('/api/tasks/'.length))
    // A move of a task the server does not have is a 404, as the route answers it, not a 200 with
    // nothing in it: the page then shows the failure instead of a move that never happened.
    if (!state.tasks.some((t) => t.id === id)) return reply({ error: 'not found' }, 404)
    const patch = body as Partial<TaskItem>
    state.tasks = state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
    return reply({ task: state.tasks.find((t) => t.id === id) })
  }

  // An /api/ call this stub does not stand in for fails visibly (and stays in `calls`), instead of
  // going to a bare origin that has no server and failing in whatever way that happens to.
  if (url.pathname.startsWith('/api/')) return reply({ error: 'harness: no fixture' }, 404)
  return realFetch(input as RequestInfo, init)
}

declare global {
  interface Window {
    boardsShell: {
      seed: (titles: string[]) => void
      reset: () => void
      refresh: () => Promise<void>
      calls: () => StubCall[]
      tasks: () => TaskItem[]
    }
  }
}

window.boardsShell = {
  seed: (titles) => {
    state.tasks = titles.map((title) => taskRow(state.nextId++, title))
    state.calls = []
  },
  reset: () => {
    state.tasks = []
    state.calls = []
    state.nextId = 1
  },
  refresh: () => client.invalidateQueries(),
  calls: () => state.calls,
  tasks: () => state.tasks,
}

const root = createRoot(document.getElementById('root')!)
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

/**
 * The page inside the shell's own content column: main is padded for the phone's bottom nav, and the
 * background is left to `body` (globals.css paints the light mode, `.dark` paints the palette) so the
 * render is the mode the app is in rather than a colour this file chose.
 */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  )
}

function render(): void {
  root.render(
    <QueryClientProvider client={client}>
      <Shell>
        <BoardsPage />
      </Shell>
    </QueryClientProvider>,
  )
}

render()
