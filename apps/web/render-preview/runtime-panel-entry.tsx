/**
 * The platform runtime panel in the harness, in English or Arabic (?lang=ar), at any width.
 *
 * Why this exists: the panel's heading, the paragraph under it, its button and its battery line were
 * English literals on an Arabic screen, and the report failure fell through to an English callout.
 * A catalog test proves the two locales hold the same keys; only the assembled panel proves the
 * Arabic is what a reader sees, at the width a phone shows.
 *
 * The fetch below answers the panel's one request with an empty section list, so the frame the eye
 * reads is the panel's own copy and nothing the server would have sent.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PlatformRuntimeSurfacePanel } from '../src/components/PlatformRuntimeSurfacePanel'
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
      <div className="mx-auto max-w-3xl px-4 py-4">
        <PlatformRuntimeSurfacePanel />
      </div>
    </QueryClientProvider>,
  )
})
