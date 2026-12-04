/** S6-AO harness entry: the real PageWorkspace with a page open, so the editor is judged inside its shell. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { PageWorkspace } from '../../src/components/pages/PageWorkspace'

// The Arabic catalog loads on demand in the app (api.ts); the harness registers it up front.
registerCatalog('ar', arabicCatalog)

// A few panels on the pages route read with a bare `fetch` instead of the transport module, which
// this harness replaces. Over file:// that fetch is a CORS failure and the panel paints "Failed to
// fetch" where its list belongs. A read that never answers keeps the panel in its own loading state
// instead: the shot is then of chrome, not of the harness.
window.fetch = () => new Promise<Response>(() => {})

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <PageWorkspace />
  </QueryClientProvider>,
)
