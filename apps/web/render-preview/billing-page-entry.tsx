/**
 * RV-billing: mount the real `/billing` route (app/billing/page.tsx), which composes the invoice
 * screen, the subscription panel and the usage meters.
 *
 * The older `billing-screen-entry.tsx` mounts `BillingScreen` alone, so no frame has ever shown the
 * two sections the page adds around it. This entry mounts the page and answers every read it and
 * its sections make - the summary, the invoice list, the records snapshot, the seller registry, the
 * usage meters and their warnings, and the subscription view - with payloads shaped by the
 * interfaces those components declare. The data is a fixture: it proves the page's loaded layout,
 * not what the server would return.
 *
 * The shell box is the app's own (`mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6`), so spacing is
 * judged against the real wrapper, and `body` wears the app's surface classes for the same reason
 * `billing-screen-entry.tsx` does.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import BillingPage from '../app/billing/page'

const WORKSPACE = 'ws-render-1'
const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('pages-active-workspace', WORKSPACE)
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const summary = {
  workspaceId: WORKSPACE,
  year: 2026,
  earliestYear: 2026,
  role: 'owner',
  canRead: true,
  plan: 'paid',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  seats: { used: 12, limit: 25 },
  counts: { invoices: 3, paid: 1, due: 1, overdue: 1 },
  nextDueOn: '2026-12-15',
  recordOnly: false,
  summary: {
    ok: true,
    year: 2026,
    subtotals: [
      { currency: 'EGP', net: '1250.00 EGP', tax: '175.00 EGP', gross: '1425.00 EGP', invoiceCount: 3 },
    ],
    splitByCurrency: false,
    emptyLine: null,
  },
  corrections: ['CN-2026-0002: credit note, shown with its effect on the totals'],
}

const invoices = {
  rows: [
    {
      number: 'INV-2026-0104',
      issuedOn: '2026-12-01',
      status: 'open',
      buyerReference: 'PO-77',
      amountMinor: 1_140_000,
      currency: 'EGP',
      dueOn: '2026-12-15',
      kind: 'invoice',
      disputeOpen: false,
      invoiceId: 'inv-4',
      handSettledOn: null,
      paymentState: { state: 'due', daysOverdue: 0 },
    },
    {
      number: 'INV-2026-0103',
      issuedOn: '2026-11-01',
      status: 'open',
      buyerReference: null,
      amountMinor: 285_000,
      currency: 'EGP',
      dueOn: '2026-11-15',
      kind: 'invoice',
      disputeOpen: false,
      invoiceId: 'inv-3',
      handSettledOn: null,
      paymentState: { state: 'overdue', daysOverdue: 19 },
    },
    {
      number: 'INV-2026-0102',
      issuedOn: '2026-10-01',
      status: 'paid',
      buyerReference: null,
      amountMinor: 285_000,
      currency: 'EGP',
      dueOn: '2026-10-15',
      kind: 'invoice',
      disputeOpen: false,
      invoiceId: 'inv-2',
      handSettledOn: null,
      paymentState: { state: 'paid', daysOverdue: 0 },
    },
  ],
  totalCount: 3,
  page: 1,
  pageCount: 1,
  timeZone: 'Africa/Cairo',
}

const records = {
  canWrite: true,
  currency: 'EGP',
  number: { number: 'INV-2026-0105' },
  identity: {
    seller: { ok: true, line: 'Nile Study Co. (Cairo)', missing: [] },
    buyer: 'Billing to Acme Learning LLC',
  },
  retention: {
    line: { key: 'billing.records.retention.legal', params: { jurisdiction: 'EG', years: 7 } },
    kept: [{ number: 'INV-2026-0102', keepUntil: '2033-10-01' }],
  },
  method: {
    present: true,
    line: {
      key: 'billing.records.method.stored',
      params: { brand: 'Visa', last4: '4242', expiry: '09/2028' },
    },
  },
  mail: { replyTo: 'billing@acme-learning.example', replyProblem: null, languageNote: '' },
  delivery: {
    rows: [{ number: 'INV-2026-0103', state: 'bounced', problem: null, bounceKind: 'mailbox full' }],
    mailTransportConnected: false,
  },
  archivePresets: ['this-year', 'last-quarter'],
  records: [
    {
      id: 'inv-4',
      number: 'INV-2026-0104',
      kind: 'invoice',
      state: 'unpaid',
      totalMinor: 1140000,
      currency: 'EGP',
      issuedOn: '2026-12-01',
    },
  ],
  exemptionStates: ['none', 'exempt'],
  correctionReasons: ['wrong-amount', 'wrong-buyer'],
}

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

// UsageMeterInput (packages/core/src/billing/usage-rows.ts): the engine's per-limit answer.
const usage = {
  plan: 'paid',
  meters: [
    { limitKey: 'cards', unit: 'cards', value: 840, measured: true, state: 'under', effectiveLimit: 5000, resetAt: null },
    { limitKey: 'aiTokens', unit: 'tokens', value: 186000, measured: true, state: 'near', effectiveLimit: 200000, resetAt: '2027-01-01' },
    { limitKey: 'storageMb', unit: 'MB', value: 1240, measured: true, state: 'under', effectiveLimit: 'unlimited', resetAt: null },
  ],
}

const warnings = {
  warnings: [
    { limitKey: 'aiTokens', share: 0.93, cycle: 'monthly', usage: 186000, limit: 200000, visible: true },
  ],
}

const subscription = {
  workspaceId: WORKSPACE,
  subscription: {
    planId: 'paid',
    state: 'active',
    billingPeriod: 'monthly',
    periodStart: '2026-12-01T00:00:00.000Z',
    periodEnd: '2027-01-01T00:00:00.000Z',
    renewalAt: '2027-01-01T00:00:00.000Z',
    cancelAtPeriodEnd: false,
    pauseUntil: null,
  },
  renewalOn: '2027-01-01',
  // `line` is what the panel prints above the period end; null makes it say "no paid period is open",
  // which is a different state from the one this fixture describes.
  line: { key: 's6l.billing.renewsOn', date: '2027-01-01' },
  daysLeft: 26,
  paidFeaturesActive: true,
  renewalPaused: false,
  pause: { periods: [1, 3], providerSupportsPause: true, note: null },
  stepUp: { action: 'pause', required: false, allowed: true, reason: null, sessionId: null },
  statement: null,
}

function payload(url: string): unknown {
  if (url.includes('/api/billing/summary')) return summary
  if (url.includes('/api/billing/invoices')) return invoices
  if (url.includes('/api/billing/records')) return records
  if (url.includes('/api/billing/settings')) return settings
  if (url.includes('/api/billing/subscription')) return subscription
  if (url.includes('/api/usage/warnings')) return warnings
  if (url.includes('/api/usage')) return usage
  if (url.includes('/api/admin/settings')) return registry
  if (url.includes('/api/admin/members')) return { members: [] }
  return {}
}

window.fetch = (async (input: RequestInfo | URL) =>
  new Response(JSON.stringify(payload(typeof input === 'string' ? input : input.toString())), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })) as typeof window.fetch

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ToastProvider>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <BillingPage />
      </div>
    </ToastProvider>
  </QueryClientProvider>,
)
