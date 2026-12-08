/** Scratch harness for /leagues: mounts the route at phone width in English or Arabic. Not committed. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import LeaguesPage from '../app/leagues/page'
import { CATALOGS, ensureAllLanes, ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

// The `ar` locale is registered as an empty placeholder, so `ensureCatalog` can resolve before the
// chunk's words are in `CATALOGS.ar`; wait for a known key so the frame is shot against a loaded
// catalog, the way a real page paints after LocaleBootstrap.
const words = async () => {
  if (!ar) return
  await ensureCatalog('ar')
  for (let i = 0; i < 150 && !CATALOGS.ar?.['leagues.page.title']; i += 1) {
    await new Promise((r) => setTimeout(r, 20))
  }
}

void Promise.all([words(), ensureAllLanes()]).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <LeaguesPage />
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  )
})
