/**
 * Browser harness: mounts the real ReaderBook against fixture data, so the page can be
 * photographed without the Next dev server (Turbopack panics on node:dgram in this box,
 * webpack dev OOMs at 2 GB).
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { ReaderBook } from '@/components/reading/ReaderBook'

const fixtures = (window as any).__FIXTURES__
const sourceId = fixtures.sourceId

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})
client.setQueryData(['reading-book', sourceId], {
  settings: DEFAULT_READER_SETTINGS,
  ...fixtures.book,
})
client.setQueryData(['reading-marks', sourceId], fixtures.marks)
client.setQueryData(['reading-anchored-marks', sourceId], fixtures.anchored)

document.documentElement.lang = fixtures.locale || 'ar'
document.documentElement.dir = 'rtl'

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      <ReaderBook sourceId={sourceId} />
    </div>
  </QueryClientProvider>,
)
