/**
 * The first-run permission prompt (#5913) and the Permission Center, in the reader's language.
 *
 * `PermissionNudge` is mounted by the shell above every page, so an Arabic reader met it before
 * anything else. Its heading and buttons were Arabic and the two sentences inside it came from
 * `PERMISSION_CATALOG` in English, because `usePermissionCopy` asks the catalog for
 * `permission.<id>.summary` / `.denied.<n>` first and no catalog defined those keys. The same
 * fallback put every summary, denial line, enabled-feature list and OS step in English on the
 * Permission Center.
 *
 * Chromium reports `Notification.permission === 'default'`, so the snapshot is `undetermined` for
 * notifications and the nudge offers that prompt without a stub.
 *
 * Query string:
 *   ?lang=ar        Arabic, with `dir=rtl`, set the way the app sets it
 *   ?lang=en        English (default)
 *   ?theme=<name>   palette, default atelier
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { PermissionNudge } from '@/components/PermissionNudge'
import { PermissionCenter } from '@/components/PermissionCenter'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'

try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  /* a document without storage still draws */
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.dataset.theme = params.get('theme') ?? 'atelier'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void (lang === 'ar' ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <div className="mx-auto max-w-3xl py-4">
        <PermissionNudge />
        <div className="px-4">
          <PermissionCenter />
        </div>
      </div>
    </QueryClientProvider>,
  )
})
