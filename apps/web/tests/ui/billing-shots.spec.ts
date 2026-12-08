import { expect, test, type Page } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  applyViewport,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

/**
 * The billing screen (/billing) rendered: the year's totals, the invoice table with one paid, one due
 * and one overdue record, and the panels under it, in English and in Arabic RTL, light and dark, at
 * 1280 and at 360.
 *
 * The screen had no browser spec: `render-preview/shoot-billing-screen.cjs` is not a browser at a
 * viewport, and `tests/dom/billing-screen.test.tsx` proves the component's states without a layout.
 * The API is stubbed in the browser, so these shots show the real client UI over fixture rows; the
 * roll-up, retention and settlement rules behind the same rows are covered by the core and repo
 * tests. What is checked here is that the screen renders its real copy in both directions and that
 * nothing pushes it wider than the viewport, at 360 especially, where the table has to scroll inside
 * its own panel instead of widening the page.
 */

const WORKSPACE_ID = 'ws_studio'
const YEAR = 2026

const summary = {
  workspaceId: WORKSPACE_ID,
  year: YEAR,
  role: 'owner',
  canRead: true,
  plan: 'free',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  seats: { used: 3, limit: 5 },
  counts: { invoices: 4, paid: 2, due: 1, overdue: 1 },
  nextDueOn: '2026-12-20',
  recordOnly: true,
  summary: {
    ok: true,
    year: YEAR,
    subtotals: [
      {
        currency: 'EGP',
        netMinor: 1_200_000,
        taxMinor: 168_000,
        grossMinor: 1_368_000,
        invoiceCount: 4,
      },
    ],
    splitByCurrency: false,
    emptyLine: null,
  },
  corrections: [],
}

const rows = [
  {
    number: 'INV-2026-0004',
    issuedOn: '2026-12-01',
    status: 'issued',
    buyerReference: 'PO-4417',
    amountMinor: 480000,
    currency: 'EGP',
    dueOn: '2026-12-20',
    kind: 'invoice',
    disputeOpen: false,
    invoiceId: 'inv_4',
    handSettledOn: null,
    paymentState: { state: 'due', daysOverdue: 0 },
  },
  {
    number: 'INV-2026-0003',
    issuedOn: '2026-11-01',
    status: 'issued',
    buyerReference: null,
    amountMinor: 360000,
    currency: 'EGP',
    dueOn: '2026-11-15',
    kind: 'invoice',
    disputeOpen: false,
    invoiceId: 'inv_3',
    handSettledOn: null,
    paymentState: { state: 'overdue', daysOverdue: 19 },
  },
  {
    number: 'INV-2026-0002',
    issuedOn: '2026-10-01',
    status: 'paid',
    buyerReference: null,
    amountMinor: 528000,
    currency: 'EGP',
    dueOn: '2026-10-15',
    kind: 'invoice',
    disputeOpen: false,
    invoiceId: 'inv_2',
    handSettledOn: '2026-10-12',
    paymentState: { state: 'paid', daysOverdue: 0 },
  },
]

// GET /api/billing/records answers recordsScreen() from packages/core/src/billing/records.ts plus the
// record rows, and BillingRecordsPanel reads that Snapshot: the number, the identity view, the
// retention and method lines as {key, params} descriptors, the mail view and the delivery rows. An
// earlier fixture mirrored the handler's input instead, so the panel took it for a failed read and
// the frame showed "The billing records could not be loaded" under the invoice table.
const records = {
  canWrite: true,
  currency: 'EGP',
  number: { number: 'INV-2026-0005' },
  identity: {
    seller: { ok: true, line: 'Studio', missing: [] },
    buyer: 'No buyer reference set',
  },
  retention: {
    line: { key: 'billing.records.retention.legal' },
    kept: [{ number: 'INV-2026-0002', keepUntil: '2033-10-01' }],
  },
  method: { present: false, line: { key: 'billing.records.method.none' } },
  mail: {
    replyTo: 'billing@studio.test',
    replyProblem: null,
    languageNote: 'Mail follows the invoice language.',
  },
  delivery: { rows: [], mailTransportConnected: true },
  archivePresets: ['this-year', 'last-year'],
  records: [
    {
      id: 'inv_4',
      number: 'INV-2026-0004',
      kind: 'invoice',
      state: 'unpaid',
      totalMinor: 480000,
      currency: 'EGP',
      issuedOn: '2026-12-01',
    },
    {
      id: 'inv_2',
      number: 'INV-2026-0002',
      kind: 'invoice',
      state: 'paid',
      totalMinor: 528000,
      currency: 'EGP',
      issuedOn: '2026-10-01',
    },
  ],
  exemptionStates: ['none'],
  correctionReasons: ['amount'],
}

// The usage section reads /api/usage (meters), /api/usage/warnings and the automations usage route.
const usageMeters = {
  plan: 'free',
  meters: [
    {
      limitKey: 'workspace_seats',
      unit: 'count',
      value: 3,
      measured: true,
      state: 'under',
      effectiveLimit: 5,
      resetAt: null,
    },
    {
      limitKey: 'hosted_storage_bytes',
      unit: 'bytes',
      value: 220000000,
      measured: true,
      state: 'near',
      effectiveLimit: 250000000,
      resetAt: null,
    },
  ],
}
const automationUsage = {
  limit: 500,
  unreadable: false,
  used: 212,
  periodStart: '2026-12-01T00:00:00.000Z',
  resetAt: '2027-01-01T00:00:00.000Z',
  drops: [],
  perRule: [],
  enabled: { count: 2, cap: 5, unreadable: false },
}

async function mock(page: Page) {
  // Registered first so the specific routes below win: the last matching route answers.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/billing/summary**', (route) => route.fulfill({ json: summary }))
  await page.route('**/api/billing/invoices**', (route) =>
    route.fulfill({
      json: { rows, totalCount: rows.length, page: 1, pageCount: 1, timeZone: 'Africa/Cairo' },
    }),
  )
  // The usage section resolves the workspace for the automations meter through /api/workspaces; left
  // to the catch-all it threw and the Automation runs row was silently absent.
  await page.route('**/api/workspaces', (route) =>
    route.fulfill({ json: { workspaces: [{ id: WORKSPACE_ID, name: 'Studio' }] } }),
  )
  // The subscription section (SUB-1) reads its own route, and its payload is the one the route
  // answers for a workspace with no open paid period: the plan here is free, so nothing renews.
  // Without this the catch-all's `{}` reached the panel, which used to take the whole screen to
  // the error boundary; the panel now says the no-renewal line instead.
  await page.route('**/api/billing/subscription**', (route) =>
    route.fulfill({
      json: {
        workspaceId: WORKSPACE_ID,
        subscription: null,
        renewalOn: null,
        line: null,
        daysLeft: null,
        pause: { periods: [1, 2, 3], providerSupportsPause: false, note: null },
        stepUp: {
          action: 'billing.subscription',
          required: false,
          allowed: false,
          reason: 'no_proof',
          sessionId: null,
        },
        statement: 's6l.billing.noRenewal',
      },
    }),
  )
  await page.route('**/api/usage**', (route) => route.fulfill({ json: usageMeters }))
  await page.route('**/api/usage/warnings**', (route) => route.fulfill({ json: { warnings: [] } }))
  await page.route('**/api/automations/usage**', (route) =>
    route.fulfill({ json: automationUsage }),
  )
  await page.route('**/api/billing/records**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    return route.fulfill({ json: records })
  })
}

/** The whole screen: header, totals, the invoice table and the panels below it. */
async function billing(page: Page, look: Look) {
  // The mock's `**/api/**` catch-all must be registered first: Playwright runs the last route that
  // matches, and prepare() answers /api/settings with the look's theme.
  await mock(page)
  await prepare(page, look)
  // The screen reads the workspace the reader is in from storage, the way the databases screen does.
  await page.addInitScript(
    (id) => window.localStorage.setItem('pages-active-workspace', id),
    WORKSPACE_ID,
  )
  await page.goto('/billing')
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  // Real copy, never a bare catalog key.
  const table = page.getByRole('table').first()
  await expect(table).toBeVisible({ timeout: 60_000 })
  // A light look has to render light: the dark class on <html> must match the look once the screen has settled.
  await expect(page.locator('html')).toHaveClass(
    look.theme === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b).*$/,
  )
  await expect(page.locator('body')).not.toContainText('billing.')
  // A frame with a failed-read callout in it is not a billing screen.
  await expect(page.locator('body')).not.toContainText('could not be loaded')
  await expect(page.locator('body')).not.toContainText('تعذّر تحميل')
  // The three payment states the screen has to tell apart are all on screen.
  await expect(table).toContainText('INV-2026-0004')
  await expect(table).toContainText('INV-2026-0003')
  await expect(table).toContainText('INV-2026-0002')
  expect(await fitsViewport(page)).toBe(true)
  // fitsViewport cannot see a table that scrolls inside its own panel: at a phone width the status
  // and the amount have to be reachable without a sideways scroll.
  if (look.width && look.width < 640) {
    const scrolls = await table.evaluate((el) => {
      const panel = el.closest('.overflow-x-auto')
      return panel ? panel.scrollWidth > panel.clientWidth + 1 : false
    })
    expect(scrolls).toBe(false)
  }
  await page.screenshot({ path: shotPath('billing', 'invoices', look), fullPage: true })
}

for (const look of LOOKS) {
  test(`billing screen (${look.rtl ? 'ar' : 'en'}, ${look.theme})`, async ({ page }) => {
    await applyViewport(page, look)
    await billing(page, look)
  })
}

// The phone pass. The invoice table is the screen most likely to widen the page, so at 360 the shot
// is read as well as asserted: a table squeezed to one character per column still passes
// fitsViewport.
for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`
  test(`billing screen at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await billing(page, look)
  })
}
