/**
 * The /tasks root page for scripts/browser-render.mjs, mounted as the page itself with every list
 * read answered empty at the fetch seam (the header is what the overflow spec measures).
 */
import './browser-env'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import TasksPage from '../../../app/tasks/page'

const reply = (body: unknown): Response =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })

window.fetch = async (input: RequestInfo | URL): Promise<Response> => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = new URL(raw, window.location.origin).pathname
  if (path === '/api/tasks-tags') return reply({ tags: [] })
  if (path === '/api/tasks-projects') return reply({ projects: [] })
  if (path === '/api/tasks-sections') return reply({ sections: [] })
  if (path === '/api/tasks-sections/assignments') return reply({ assignments: [] })
  return reply({ tasks: [] })
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <div className="min-h-dvh">
      <main className="mx-auto w-full max-w-3xl px-4 pt-4">
        <TasksPage />
      </main>
    </div>
  </QueryClientProvider>,
)
