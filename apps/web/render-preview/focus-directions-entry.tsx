/**
 * Focus page harness: the real `/focus` page and the redesign directions, photographed at phone width.
 *
 * `?d=baseline` mounts `app/focus/page.tsx` as it ships today; `?d=<direction>` mounts one of the
 * prototypes in `focus-directions.tsx`. Every `/api` call answers 404 JSON, so a panel shows its own
 * empty or load-failed state and never invented data.
 *
 * Variants ride the query string: `?lang=ar` (RTL + the Arabic catalog) and `?d=`.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import FocusPage from '../app/focus/page'
import { DIRECTIONS } from './focus-directions'

window.fetch = async () =>
  new Response(JSON.stringify({ error: 'focus harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })

const q = new URLSearchParams(location.search)
if (q.get('lang') === 'ar') {
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
  try {
    localStorage.setItem('language.locale', JSON.stringify('ar'))
  } catch {}
}

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const wanted = q.get('d') || 'baseline'
const Direction = DIRECTIONS[wanted]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void (async () => {
  if (q.get('lang') === 'ar') await ensureCatalog('ar')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={qc}>
      {/* The app shell's own content box: the width and padding /focus really renders inside. */}
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {wanted === 'baseline' ? (
          <FocusPage />
        ) : Direction ? (
          <Direction running={q.get('running') === '1'} task={q.get('task') ?? ''} />
        ) : (
          <p>no {wanted}</p>
        )}
      </div>
    </QueryClientProvider>,
  )
})()
