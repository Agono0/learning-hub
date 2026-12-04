/** S6-AO harness entry: the real PageWorkspace with a page open, so the editor is judged inside its shell. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { PageWorkspace } from '../../src/components/pages/PageWorkspace'

// The Arabic catalog loads on demand in the app (api.ts); the harness registers it up front.
registerCatalog('ar', arabicCatalog)

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <PageWorkspace />
  </QueryClientProvider>,
)
