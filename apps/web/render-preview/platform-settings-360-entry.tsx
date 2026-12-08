/**
 * The five platform settings panels in the harness, in English or Arabic (?lang=ar), at 360.
 *
 * Why this exists: #5586 ships the Arabic catalog for these panels. A catalog test proves the two
 * locales hold the same keys; only the assembled panels prove the Arabic is what a reader sees, and
 * that no English sentence is left on the screen. The panels are rendered in the order the settings
 * page stacks them, with no stubs: they read their words and their facts from the same modules the
 * route uses.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import { PlatformBrowserPanel } from '../src/components/PlatformBrowserPanel'
import { PlatformDirectionPanel } from '../src/components/PlatformDirectionPanel'
import { PlatformFailurePanel } from '../src/components/PlatformFailurePanel'
import { PlatformRefusalPanel } from '../src/components/PlatformRefusalPanel'
import { PlatformSurfacePanel } from '../src/components/PlatformSurfacePanel'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
// One panel per shot: five at 360 is taller than a browser will photograph in one frame.
const only = params.get('panel') || 'all'
const show = (name: string) => only === 'all' || only === name
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastProvider>
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-4">
          {show('browser') && <PlatformBrowserPanel />}
          {show('direction') && <PlatformDirectionPanel />}
          {show('failure') && <PlatformFailurePanel />}
          {show('refusal') && <PlatformRefusalPanel />}
          {show('surface') && <PlatformSurfacePanel />}
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  )
})
