import { writeFileSync } from 'node:fs'
import path from 'node:path'
import React, { type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui'
import { PlatformDigestPanel } from '@/components/PlatformDigestPanel'
import { PlatformDeliveryPanel } from '@/components/PlatformDeliveryPanel'
import { PlatformServerPanel } from '@/components/PlatformServerPanel'
import PlatformServerDiagnosticsPage from '../app/diagnostics/platform-server/page'
import {
  PROBE_QUERY_KEY,
  buildProbePayload,
  deliveries,
  digestStatus,
  platformServerReport,
  serverSurface,
} from './payloads'

const variant = process.env.VARIANT === 'ar' ? 'ar' : 'en'

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      retry: false,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
    },
  },
})
client.setQueryData(['platform-digest'], digestStatus)
client.setQueryData(['platform-deliveries'], deliveries)
client.setQueryData(['platform-server-surface'], serverSurface)
client.setQueryData(['diagnostics', 'platform-server'], platformServerReport)

const SHELL = 'mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6'

const html = (body: string): string =>
  `<!doctype html><html lang="${variant}" dir="${variant === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link rel="stylesheet" href="./panel.css"></head><body><div class="${SHELL}">${body}</div></body></html>`

const render = (node: ReactElement): string =>
  renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <ToastProvider>{node}</ToastProvider>
    </QueryClientProvider>,
  )

const out = (name: string, node: ReactElement): void => {
  const body = render(node)
  writeFileSync(path.join(import.meta.dirname, `${name}-${variant}.html`), html(body))
  console.log(name, variant, 'chars', body.length)
}

void (async () => {
  client.setQueryData(PROBE_QUERY_KEY, await buildProbePayload())
  out('diagnostics-platform-server', <PlatformServerDiagnosticsPage />)
  out('diagnostics-panel', <PlatformServerPanel />)
  out('inbox-digest', <PlatformDigestPanel />)
  out('notifications', <PlatformDeliveryPanel />)
})()
