import { writeFileSync } from 'node:fs'
import path from 'node:path'
import React, { type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'
import '../app/shell-lane-catalogs'
import '@/components/shared-lane-catalogs'
import '@/components/forms/forms-lane-catalogs'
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

// A static render never runs effects, so `loadEveryLane` (use-app-translator.ts) never fires. Register
// the whole English catalog, as support-entry.tsx does, so a shot shows what a user sees after mount.
registerWholeEnglish(en)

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
  // Arabic is a chunk of its own, not part of the English bundle: a translator built before it lands
  // resolves every key as English, which is exactly what the ar shell did.
  await ensureCatalog(variant)
  client.setQueryData(PROBE_QUERY_KEY, await buildProbePayload())
  // The ar shell is the same screen read right to left, so every panel has to be told which
  // language it is drawing: `language.locale` comes from device storage, which a static render does
  // not have, and without the prop the ar shell rendered English sentences inside an RTL page.
  out('diagnostics-platform-server', <PlatformServerDiagnosticsPage locale={variant} />)
  out('diagnostics-panel', <PlatformServerPanel locale={variant} />)
  out('inbox-digest', <PlatformDigestPanel locale={variant} />)
  out('notifications', <PlatformDeliveryPanel locale={variant} />)
})()
