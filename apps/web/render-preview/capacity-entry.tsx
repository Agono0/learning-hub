/** /diagnostics/capacity mounted as the route's own default export, inside the query provider. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CapacityPage from '../app/diagnostics/capacity/page'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <CapacityPage />
  </QueryClientProvider>,
)
