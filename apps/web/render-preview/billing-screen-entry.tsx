/**
 * Browser harness for /billing and /settings/billing (spec 15, BIL-001, BIL-003, YBS-001).
 *
 * One entry, four states, chosen by the query string so a single build photographs all of them:
 *   ?screen=billing&state=empty      a workspace with no invoice
 *   ?screen=billing&state=populated  three invoices, a year total and a correction
 *   ?screen=billing&state=refused    a caller who may not read the bill
 *   ?screen=billing&state=records-failed  the summary answers, the records read 503s (#2688)
 *   ?screen=settings&state=locked    the settings section once an invoice exists
 *   ?screen=settings&state=editable  the settings section before the first invoice
 *
 * The transport is the app's own `apiGet`; only the network leg is answered here, so the components
 * run their real query building, parsing and error handling.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { BillingScreen } from '@/components/BillingScreen'
import { BillingSettings } from '@/components/BillingSettings'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const WORKSPACE = 'ws-render-1'
const params = new URLSearchParams(window.location.search)
const screen = params.get('screen') ?? 'billing'
const state = params.get('state') ?? 'empty'

window.localStorage.setItem('pages-active-workspace', WORKSPACE)

const summaryEmpty = {
  workspaceId: WORKSPACE,
  year: 2026,
  role: 'owner',
  canRead: true,
  plan: 'paid',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  seats: { used: 12, limit: 25 },
  counts: { invoices: 0, paid: 0, due: 0, overdue: 0 },
  nextDueOn: null,
  recordOnly: true,
  summary: { ok: true, year: 2026, subtotals: [], splitByCurrency: false, emptyLine: null },
  corrections: [],
}

const summaryPopulated = {
  ...summaryEmpty,
  counts: { invoices: 3, paid: 1, due: 1, overdue: 1 },
  nextDueOn: '2026-12-15',
  summary: {
    ok: true,
    year: 2026,
    subtotals: [
      {
        currency: 'EGP',
        netMinor: 125_000,
        taxMinor: 17_500,
        grossMinor: 142_500,
        invoiceCount: 3,
      },
    ],
    splitByCurrency: false,
    emptyLine: null,
  },
  corrections: ['CN-2026-0002: credit note, shown with its effect on the totals'],
}

const summaryRefused = { ...summaryEmpty, role: 'member', canRead: false }

const listEmpty = { rows: [], totalCount: 0, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' }

const listPopulated = {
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
      paymentState: { state: 'paid', daysOverdue: 0 },
    },
  ],
  totalCount: 3,
  page: 1,
  pageCount: 1,
  timeZone: 'Africa/Cairo',
}

const settingsLocked = {
  workspaceId: WORKSPACE,
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  currencyEditable: false,
  invoiceCount: 3,
}

const settingsEditable = { ...settingsLocked, currencyEditable: true, invoiceCount: 0 }

// The records panel's snapshot (BillingRecordsPanel). Before S40 nothing answered
// /api/billing/records, so the panel showed "could not be loaded" under every populated shot.
const recordsSnapshot = {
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
  mail: {
    replyTo: 'billing@acme-learning.example',
    replyProblem: null,
    languageNote: '',
  },
  delivery: {
    rows: [
      { number: 'INV-2026-0103', state: 'bounced', problem: null, bounceKind: 'mailbox full' },
    ],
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
    {
      id: 'inv-3',
      number: 'INV-2026-0103',
      kind: 'invoice',
      state: 'unpaid',
      totalMinor: 285000,
      currency: 'EGP',
      issuedOn: '2026-11-01',
    },
  ],
  exemptionStates: ['none', 'exempt'],
  correctionReasons: ['wrong-amount', 'wrong-buyer'],
}

/**
 * The same snapshot for a workspace with no invoices: every field the panel reads, with no records.
 *
 * The panel treats a reply it cannot read as a failed read (`BillingRecordsPanel.tsx:93`), so the
 * `{}` this preset used to answer for every state except `populated` drew "the records could not be
 * loaded" under the empty-invoice screen. That is a state the app never had, and it is the picture
 * #2688 is about, so the preset was manufacturing the defect it was supposed to photograph.
 */
const recordsEmpty = {
  ...recordsSnapshot,
  number: { number: 'INV-2026-0105' },
  records: [],
  delivery: { rows: [], mailTransportConnected: false },
}

/**
 * `/api/admin/settings` answers the four seller keys. The settings screen reads them separately from
 * the currency, and a failed read is drawn as "the seller block could not be saved" - so an
 * unstubbed GET made both settings shots report a read failure as a save failure.
 */
const registry = {
  values: [
    { key: 'billingSellerLegalName', value: 'Learning Hub for Education SARL' },
    { key: 'billingSellerAddress', value: '12 Sharia El Nil, Cairo, Egypt' },
    { key: 'billingSellerRegistration', value: 'EG-204-8891' },
    { key: 'billingSellerContact', value: 'billing@learning-hub.example' },
  ],
}

function payload(url: string): unknown {
  if (url.includes('/api/admin/settings')) return registry
  if (url.includes('/api/billing/records'))
    return state === 'populated' ? recordsSnapshot : recordsEmpty
  if (url.includes('/api/billing/settings'))
    return state === 'editable' ? settingsEditable : settingsLocked
  if (url.includes('/api/billing/invoices'))
    return state === 'populated' ? listPopulated : listEmpty
  if (state === 'refused') return summaryRefused
  if (state === 'populated') return summaryPopulated
  return summaryEmpty
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const stubbed = url.includes('/api/billing/') || url.includes('/api/admin/settings')
  if (!stubbed) return realFetch(input as RequestInfo, init)
  // A partial failure, which the page can really meet: the summary and the invoice list answer, the
  // records read does not. `state=records-failed` is the honest frame for #2688.
  if (state === 'records-failed' && url.includes('/api/billing/records'))
    return new Response('{"error":"unavailable"}', {
      status: 503,
      headers: { 'content-type': 'application/json' },
    })
  return new Response(JSON.stringify(payload(url)), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

// `?lang=ar` sets the language the way the app does (`language.locale` in localStorage, then
// lang/dir on <html>), so the translator, not just the page direction, is Arabic.
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// The app puts the page surface on <body> (globals.css: `body { @apply bg-neutral-50
// text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100 }`), not on a wrapper. Doing
// it here instead of on a div is what makes the light shot a light shot: `bg-hub-bg` would paint the
// dark palette surface even with no `.dark` class on the page.
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The page shell the app layout gives these routes: the component itself owns no outer padding.
// The Arabic catalog is a lazy chunk in the app; wait for it so the first paint is already Arabic.
// The route this entry stands in for: the shell highlights Billing rather than billing-screen.html.
setHarnessPathname(screen === 'settings' ? '/settings/billing' : '/billing')

// The layout's own tree, not a bare <main>: the shot is the app's chrome, glass layer and provider
// tree around the page (#8002). The page's own outer padding still comes from the layout, so the
// wrapper that used to sit here is gone.
void ensureCatalog(lang).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      {screen === 'settings' ? <BillingSettings /> : <BillingScreen />}
    </LayoutTree>,
  )
})
