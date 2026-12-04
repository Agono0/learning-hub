/** S39: seven /settings/* routes with populated stub answers, in English or Arabic (?lang=ar). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import Billing from '../app/settings/billing/page'
import Capture from '../app/settings/capture/page'
import Developer from '../app/settings/developer/page'
import Devices from '../app/settings/devices/page'
import Privacy from '../app/settings/privacy/page'
import Security from '../app/settings/security/page'
import Storage from '../app/settings/storage/page'

const ROUTES: Record<string, React.ComponentType> = {
  billing: Billing,
  capture: Capture,
  developer: Developer,
  devices: Devices,
  privacy: Privacy,
  security: Security,
  storage: Storage,
}

const params = new URLSearchParams(location.search)
const Page = ROUTES[params.get('route') ?? ''] ?? (() => <p>unknown route</p>)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'
// The app loads the Arabic chunk on demand (LocaleBootstrap); do the same before the first paint.
void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <Page />
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  ),
)
