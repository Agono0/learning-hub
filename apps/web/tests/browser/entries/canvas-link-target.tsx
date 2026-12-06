/**
 * The /canvas page for scripts/browser-render.mjs, mounted as the page itself with the transport
 * stubbed at the fetch seam so the node's normal and armed states can be looked at in a real
 * browser.
 *
 * Why a stub: the harness serves a static bundle from a bare origin, so there is no Next server
 * behind it. `apiGet`/`apiSend` both end in `fetch`, so answering `fetch` keeps every other layer
 * real - the react-query query, the node markup, the keyboard handlers, the link panel. Two notes
 * are seeded so a connection can actually be drawn.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CanvasPage from '../../../app/canvas/page'

const canvasRow = {
  id: 1,
  title: 'Test canvas',
  items: [
    { id: 'it-1', kind: 'note', text: 'seed note', x: 40, y: 150, w: 240 },
    { id: 'it-2', kind: 'note', text: 'second note', x: 330, y: 150, w: 240 },
  ],
  edges: [],
  updatedAt: '2026-01-01T00:00:00.000Z',
}

interface StubCall {
  method: string
  url: string
}

const calls: StubCall[] = []

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  calls.push({ method, url })
  const body = method === 'GET' ? { canvases: [canvasRow] } : { canvas: canvasRow }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}) as typeof fetch

;(globalThis as unknown as { canvasStub: { calls: StubCall[] } }).canvasStub = { calls }

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <CanvasPage />
  </QueryClientProvider>,
)
