/**
 * /settings/account in the harness: the principal section (handle + address), in English or Arabic
 * (?lang=ar), in one of the seat states the new /api/me/workspaces route can answer with
 * (?state=seats|noseat|error, served by account.html's fetch stub).
 *
 * Why this exists: #3323 changes where the section learns the workspace id from - the owner-only
 * admin list before, the caller's own seats now - and adds a seat picker, a single-seat line and
 * two failure states. None of that has pixels without a stub that answers the way a member's hub
 * does, which is the case the old code got wrong.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import AccountSettingsPage from '../app/settings/account/page'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <AccountSettingsPage />
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  )
})
