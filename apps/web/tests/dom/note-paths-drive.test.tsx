/**
 * The real drive for #3004: the page mounted against the real handlers and a real database.
 *
 * `note-paths-workspace.test.tsx` proves the request carries a workspace id, which is a claim
 * about the caller. This file is the other claim, the one the sweep made when it found the
 * defect: that the page renders its content when the handlers answer for real. Nothing here
 * mocks the transport. `fetch` is pointed at the route modules themselves, over a sqlite
 * database with a workspace and pages in it.
 *
 * happy-dom's `Request` drops `cookie` and `host` as forbidden headers and the principal is read
 * from the cookie, so each request gets its session headers put back on the instance before it
 * reaches a handler. That is the only seam in this file.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from '../helpers/principal'
import { seatWorkspace } from '../helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-notes-paths-drive-')), 'd.db')

type Handler = (req: Request) => Promise<Response>

let workspaceId = ''
let headers: Record<string, string> = {}
const handlers = new Map<string, Handler>()
/** Every URL the components asked for, so a test can say which reads it drove. */
const asked: string[] = []
/** The status each asked URL came back with, so a test can say the read landed rather than 400. */
const answered = new Map<string, number>()

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })

function mount(node: React.ReactNode) {
  return render(<QueryClientProvider client={client()}>{node}</QueryClientProvider>)
}

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  headers = ownerHeaders()

  // A workspace with content in it, seated in the auth table the seat check reads.
  workspaceId = dbm.createPageWorkspace('Drive notes').id
  seatWorkspace(workspaceId)
  dbm.createStoredPage({ workspaceId, title: 'algebra/quadratics', markdown: 'x squared' })
  dbm.createStoredPage({ workspaceId, title: 'history/rome', markdown: 'the republic' })

  const [pages, workspaces, databases] = await Promise.all([
    import('@/server/handlers/pages/route'),
    import('@/server/handlers/workspaces/route'),
    import('@/server/handlers/databases/route'),
  ])
  handlers.set('/api/pages', (req) => pages.GET(req))
  handlers.set('/api/workspaces', (req) => workspaces.GET(req))
  handlers.set('/api/databases', (req) => databases.GET(req))

  const [highlights, workload, prefs] = await Promise.all([
    import('@/server/handlers/reading/highlights/route'),
    import('@/server/handlers/workload/route'),
    import('@/server/handlers/notifications/prefs/route'),
  ])
  handlers.set('/api/reading/highlights', (req) =>
    req.method === 'POST' ? highlights.POST(req) : highlights.GET(req),
  )
  handlers.set('/api/workload', (req) => workload.GET(req))
  handlers.set('/api/notifications/prefs', (req) => prefs.GET(req))

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
      'http://localhost',
    )
    asked.push(url.pathname + url.search)
    const handler = handlers.get(url.pathname)
    if (!handler) {
      return new Response(JSON.stringify({ error: `no handler in this drive: ${url.pathname}` }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    }
    const req = new Request(url, { method: init?.method ?? 'GET', body: init?.body ?? undefined })
    Object.defineProperty(req, 'headers', {
      value: new Headers({ ...headers, ...((init?.headers as Record<string, string>) ?? {}) }),
    })
    const res = await handler(req)
    answered.set(url.pathname + url.search, res.status)
    return res
  }) as typeof fetch
})

describe('the /notes/paths screen against the real handlers', () => {
  it('lists what it read and previews a link from the real titles', async () => {
    const { NotePathsStudio } = await import('@/components/notes/NotePathsStudio')
    mount(<NotePathsStudio />)

    await waitFor(() => expect(asked.some((u) => u.startsWith('/api/pages?'))).toBe(true))
    // The request names a workspace, and it is the one the resolver found.
    expect(asked.find((u) => u.startsWith('/api/pages?'))).toBe(
      `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
    )
    // Two rows came back and the listing counted them; before the fix there was no list at all.
    await waitFor(() => expect(screen.getByTestId('deeper').textContent).toMatch(/2/))
    expect(screen.queryByText(/could not be loaded/i)).toBeNull()

    // The note titles are real: a link to one of them previews as present, not missing.
    fireEvent.change(screen.getByLabelText(/note title to link to/i), {
      target: { value: 'algebra/quadratics' },
    })
    await waitFor(() =>
      expect(screen.getByTestId('display-text').textContent).toContain('quadratics'),
    )
  })
})

describe('the other two /api/pages readers against the real handlers', () => {
  it('AlternateRoutesPanel reads the page list with the workspace, over the real handler', async () => {
    const { AlternateRoutesPanel } = await import('@/components/knowledge/AlternateRoutesPanel')
    const graph = {
      nodes: [
        { id: 'n1', title: 'algebra/quadratics', degree: 1 },
        { id: 'n2', title: 'history/rome', degree: 1 },
      ],
      edges: [{ from: 'n1', to: 'n2', weight: 1 }],
    }
    mount(<AlternateRoutesPanel graph={graph} initialFrom="n1" initialTo="n2" />)

    await waitFor(() => expect(asked.some((u) => u.startsWith('/api/pages?'))).toBe(true))
    expect(asked.find((u) => u.startsWith('/api/pages?'))).toBe(
      `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
    )
    // The panel renders its summary over the real map rather than crashing on a refused read.
    expect(screen.getByTestId('alt-reason').textContent ?? '').not.toBe('')
  })

  it('ClipPlanPanel offers the workspace pages as destinations, over the real handler', async () => {
    const { ClipPlanPanel } = await import('@/components/capture/intake/ClipPlanPanel')
    mount(<ClipPlanPanel />)

    // The picker only ever offered the inbox before: both reads were refused for want of the id.
    await waitFor(() => expect(screen.getByText('algebra/quadratics')).toBeTruthy())
    expect(screen.getByText('history/rome')).toBeTruthy()
    expect(asked.some((u) => u.startsWith('/api/databases?'))).toBe(true)
  })
})

describe('the review-load read in ResurfacePanel against the real handler', () => {
  it('asks a horizon the handler accepts, and the handler refuses the one it used to ask', async () => {
    const { ResurfacePanel } = await import('@/components/reading/ResurfacePanel')
    mount(<ResurfacePanel />)

    await waitFor(() => expect(asked.some((u) => u.startsWith('/api/workload?'))).toBe(true))
    const workloadAsk = asked.find((u) => u.startsWith('/api/workload?')) ?? ''
    expect(workloadAsk).toContain('days=7')
    await waitFor(() => expect(answered.get(workloadAsk)).toBe(200))
    // The highlights read landed too, so the panel is not a silent empty screen.
    const highlightsAsk = asked.find((u) => u.startsWith('/api/reading/highlights?')) ?? ''
    expect(highlightsAsk).not.toBe('')
    await waitFor(() => expect(answered.get(highlightsAsk)).toBe(200))

    // The horizon this PR replaced, straight at the real handler: a 400, which is why the load
    // figure was always unknown before the fix (#2947).
    const { GET } = await import('@/server/handlers/workload/route')
    const req = new Request('http://localhost/api/workload?days=1')
    Object.defineProperty(req, 'headers', { value: new Headers(headers) })
    const refused = await GET(req)
    expect(refused.status).toBe(400)
  })
})
