/** RV-forms: mount the /forms route's FormsWorkspace so its own first paint is photographed. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import FormsPage from '../app/forms/page'

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'
// AppShell's content box (docs/render-verification.md): the page is judged inside it.
createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ToastProvider>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <FormsPage />
      </div>
    </ToastProvider>
  </QueryClientProvider>,
)
