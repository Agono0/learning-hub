/**
 * Throwaway verification host: the two panels the overflow sweep flagged, client-rendered over the
 * same payloads the static diagnostics shells use. The static shells are renderToStaticMarkup with no
 * hydration, so a mask that is measured in an effect cannot appear there; this mounts them the way
 * the app does. ?lang=ar for the Arabic catalog.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import { ToastProvider } from '@/ui'
import { PlatformDeliveryPanel } from '@/components/PlatformDeliveryPanel'
import { PlatformServerPanel } from '@/components/PlatformServerPanel'
import { PlatformProbePanel } from '@/components/PlatformProbePanel'
import {
  PROBE_QUERY_KEY,
  buildProbePayload,
  deliveries,
  digestStatus,
  platformServerReport,
  serverSurface,
} from './payloads'

const q = new URLSearchParams(location.search)
const ar = q.get('lang') === 'ar'
if (ar) {
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
}

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnMount: false } },
})
client.setQueryData(['platform-digest'], digestStatus)
client.setQueryData(['platform-deliveries'], deliveries)
client.setQueryData(['platform-server-surface'], serverSurface)
client.setQueryData(['diagnostics', 'platform-server'], platformServerReport)

void (async () => {
  if (ar) await ensureCatalog('ar')
  client.setQueryData(PROBE_QUERY_KEY, await buildProbePayload())
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <PlatformProbePanel />
          <PlatformServerPanel />
          <PlatformDeliveryPanel />
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  )
})()
