/**
 * RV-settings-billing: mount the real `/settings/billing` route (app/settings/billing/page.tsx),
 * which is the billing settings section: the workspace currency and timezone, and the seller block
 * the invoice reads.
 *
 * `billing-screen-entry.tsx` mounts `BillingSettings` inside its own `?screen=settings` states; this
 * entry mounts the route as the app serves it, inside the app shell's box, so the frame is of the
 * page a person opens rather than of the component in a harness main. It answers the two reads the
 * section makes: `/api/billing/settings` and the `/api/admin/settings` registry the seller block
 * comes from. The data is a fixture.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { ToastProvider } from '@/ui/Toast'
import BillingSettingsPage from '../app/settings/billing/page'

const WORKSPACE = 'ws-render-1'
const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('pages-active-workspace', WORKSPACE)
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// BillingSettings' SettingsPayload: the currency is fixed once an invoice exists, which is the state
// this frame shows (three invoices in the workspace).
const settings = {
  workspaceId: WORKSPACE,
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  currencyEditable: false,
  invoiceCount: 3,
}

const registry = {
  values: [
    { key: 'billingSellerLegalName', value: 'Learning Hub for Education SARL' },
    { key: 'billingSellerAddress', value: '12 Sharia El Nil, Cairo, Egypt' },
    { key: 'billingSellerRegistration', value: 'EG-204-8891' },
    { key: 'billingSellerContact', value: 'billing@learning-hub.example' },
  ],
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  const body = url.includes('/api/admin/settings')
    ? registry
    : url.includes('/api/billing/settings')
      ? settings
      : {}
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}) as typeof window.fetch

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/settings/billing')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <ToastProvider>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <BillingSettingsPage />
      </div>
    </ToastProvider>
  </LayoutTree>,
)
