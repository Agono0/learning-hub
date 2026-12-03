/** /settings/admin mounted as the route's own default export, inside the app's query provider. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AdminConsoleSettingsPage from '../app/settings/admin/page'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <AdminConsoleSettingsPage />
  </QueryClientProvider>,
)
