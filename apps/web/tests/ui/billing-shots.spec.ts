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
      { currency: 'EGP', net: '12,000.00', tax: '1,680.00', gross: '13,680.00', invoiceCount: 4 },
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

// GET /api/billing/records answers exactly this shape (apps/web/src/server/handlers/billing/
// records/route.ts): flat values plus the record rows, and no {key, params} descriptors anywhere.
// The first version of this fixture invented descriptors, and React rendered one as a child and
// threw #31, which put the whole page on the error boundary.
const records = {
  workspaceId: WORKSPACE_ID,
  role: 'owner',
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  today: '2026-12-04',
  now: '2026-12-04T09:00:00.000Z',
  records: [],
  seller: {
    legalName: 'Studio',
    address: 'Cairo',
    registration: '',
    contact: 'billing@studio.test',
  },
  buyerReference: null,
  invoiceLanguage: null,
  mailLanguage: null,
  jurisdiction: '',
  plan: 'free',
  displayLanguage: 'en',
  contacts: {
    primary: {
      memberId: 1,
      email: 'owner@studio.test',
      isMember: true,
      addressVerified: true,
    },
    second: null,
  },
  extras: [],
  sends: [],
  method: null,
  creditBalanceMinor: 0,
  canWrite: true,
  exemptionStates: ['none'],
  correctionReasons: ['amount'],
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
  await page.route('**/api/billing/records**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    return route.fulfill({ json: records })
  })
}

/** The whole screen: header, totals, the invoice table and the panels below it. */
async function billing(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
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
  await expect(page.locator('body')).not.toContainText('billing.')
  // The three payment states the screen has to tell apart are all on screen.
  await expect(table).toContainText('INV-2026-0004')
  await expect(table).toContainText('INV-2026-0003')
  await expect(table).toContainText('INV-2026-0002')
  expect(await fitsViewport(page)).toBe(true)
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
