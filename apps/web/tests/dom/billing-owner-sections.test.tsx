/**
 * The five lane B sections of /settings/billing, mounted the way the page mounts them.
 *
 * This is a behaviour test, not a rendering test. It mounts `BillingOwnerSections` - the component
 * `app/settings/billing/page.tsx` actually renders - with no props, and lets each section do its own
 * read through `@/lib/transport`. The transport is the only thing faked, because the routes behind it
 * are proved by `tests/billing-owner-api.test.ts`; everything between the mount and the words is real.
 *
 * What it proves: each section asks its own URL with the workspace it resolved, and the markup a person
 * reads says what the payload means - every meter with its number and the sentence that says what
 * counts toward it, a meter with no reading shown as not measured instead of a confident zero, the size
 * unit with the at-cap sentence, a quote that says it is not an invoice and carries its expiry and
 * priced day, a settlement that says the mark ends overdue counting with no provider call and needs a
 * fresh sign-in, a pending claim that says invoices keep charging tax, and a seller block that refuses
 * by naming the fields it is missing.
 *
 * What it does not prove: layout. There is no layout engine here, so overflow, column collision, Arabic
 * direction and a 360px screen are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const calls: { url: string; options: unknown }[] = []

const plans = {
  plan: { plan: 'free', source: 'entitlements', resolvedAt: '2026-03-01T00:00:00Z', warnings: [] },
  meters: [
    {
      limitKey: 'ai_requests_monthly',
      unit: 'requests',
      countingRule: 'served requests',
      windowStart: '2026-03-01',
      cap: 100,
      used: 40,
      measured: true,
      remaining: 60,
      atCap: false,
      startLine: 'A request counts once it is served; one refused for a bad input never counts.',
      limitNote: null,
    },
    {
      limitKey: 'published_pages',
      unit: 'count',
      countingRule: 'pages that exist',
      windowStart: '2026-03-01',
      cap: 10,
      used: null,
      measured: false,
      remaining: null,
      atCap: false,
      startLine:
        'A page counts while it is published; publishing it again does not count it twice.',
      limitNote: null,
    },
  ],
  metersWithoutStartLine: [],
  apiCountingLines: [],
  sizeLimit: {
    unit: 'characters',
    imageAllowanceChars: 2000,
    indicatorFrom: 0.9,
    capCharacters: 1000,
    refusalAtCap: 'This page is 1,000 characters; the limit is 1,000 characters.',
  },
  canDecide: false,
  requests: [],
  plans: ['free', 'paid'],
}

const quotes = [
  {
    id: 'q1',
    number: 'Q-2026-0001',
    plan: 'paid',
    seats: 5,
    period: 'annual',
    currency: 'USD',
    totalMinor: 12_000,
    pricedOn: '2026-03-01',
    issuedOn: '2026-03-02',
    expiresOn: '2026-04-01',
    state: 'open',
    statement: 'This is a quote, not an invoice.',
  },
]

const invoices = [
  {
    id: 'inv1',
    number: 'LH-2026-000001',
    status: 'issued',
    totalMinor: 5_000,
    currency: 'USD',
    issuedAt: '2026-03-01T10:00:00Z',
  },
]

const exemptions = {
  current: { state: 'pending', kind: 'charity', taxLine: '' },
  claims: [
    {
      id: 'c1',
      kind: 'charity',
      authorityId: 'EG-TAX-1',
      evidenceRef: 'letter-2026-01.pdf',
      state: 'pending',
      claimedOn: '2026-05-01T10:00:00Z',
      decidedOn: null,
      decidedVia: null,
    },
  ],
}

const sellerMissing = {
  configured: false,
  block: null,
  refusal: 'missing',
  missing: ['legalName', 'address'],
  changePath: {
    editableInUi: false,
    source: 'configuration',
    recorded: true,
    affectsIssuedInvoices: false,
  },
  regionsConfigured: [],
}

const sellerConfigured = {
  configured: true,
  block: {
    legalName: 'شركة التعلّم المحدودة',
    address: 'القاهرة، مصر',
    registration: 'CR-12345',
    contact: 'billing@example.com',
  },
  refusal: null,
  missing: [],
  changePath: {
    editableInUi: false,
    source: 'configuration',
    recorded: true,
    affectsIssuedInvoices: false,
  },
  regionsConfigured: [],
}

let seller = sellerMissing

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string, options?: unknown) => {
    calls.push({ url, options })
    const bodies: Record<string, unknown> = {
      '/api/admin/workspaces': { workspaces: [{ id: 'ws-1' }] },
      '/api/billing/plans': plans,
      '/api/billing/quotes': { quotes },
      '/api/billing/invoices': { invoices },
      '/api/billing/exemptions': exemptions,
      '/api/billing/seller': seller,
    }
    return Promise.resolve(bodies[url] ?? {})
  },
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

// Imported after the mock so the sections pick up the faked transport.
import { BillingOwnerSections } from '@/components/billing/BillingOwnerSections'

beforeEach(() => {
  calls.length = 0
  seller = sellerMissing
})

function mount() {
  // The sections read the workspace through the app's query cache, so a mount needs the provider.
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BillingOwnerSections locale="en" />
    </QueryClientProvider>,
  )
}

describe('the sections mounted as the page mounts them', () => {
  it('asks each section its own URL with the workspace the mount resolved', async () => {
    mount()
    await screen.findByText('Q-2026-0001')
    const urls = calls.map((c) => c.url)
    for (const url of [
      '/api/billing/plans',
      '/api/billing/quotes',
      '/api/billing/invoices',
      '/api/billing/exemptions',
      '/api/billing/seller',
    ]) {
      expect(urls).toContain(url)
    }
    for (const call of calls.filter((c) => c.url.startsWith('/api/billing/'))) {
      expect(call.options).toMatchObject({ workspaceId: 'ws-1' })
    }
  })

  it('shows each meter with its number and the sentence that says what counts toward it', async () => {
    mount()
    // The limit key appears twice: once as the meter's own row and once as the option in the
    // plan-change form, so this counts occurrences rather than demanding one.
    expect((await screen.findAllByText('ai_requests_monthly')).length).toBeGreaterThan(0)
    expect(screen.getByText('40 / 100')).toBeTruthy()
    expect(
      screen.getByText(
        'A request counts once it is served; one refused for a bad input never counts.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByText(
        'A page counts while it is published; publishing it again does not count it twice.',
      ),
    ).toBeTruthy()
  })

  it('says a meter with no reading is not measured rather than showing a confident zero', async () => {
    mount()
    expect(await screen.findByText('Not measured yet / 10')).toBeTruthy()
  })

  it('states the size unit and the sentence a person reads at the cap', async () => {
    mount()
    expect(await screen.findByText(/Each image counts as 2,000 characters/)).toBeTruthy()
    expect(
      screen.getByText(
        'At the cap a person reads: This page is 1,000 characters; the limit is 1,000 characters.',
      ),
    ).toBeTruthy()
  })

  it('keeps a quote apart from an invoice in words, and shows its expiry and priced day', async () => {
    mount()
    expect(await screen.findByText('Q-2026-0001')).toBeTruthy()
    expect(screen.getByText(/A quote is not an invoice/)).toBeTruthy()
    // Both dates have to appear beside their own label, not merely somewhere on the section.
    // The day is formatted for the reader now (formatAppDate), so the label and the year are what
    // the test can hold onto without pinning a locale's month name.
    expect(screen.getByText(/Expires: .*2026/)).toBeTruthy()
    expect(screen.getByText(/Prices read on: .*2026/)).toBeTruthy()
  })

  it('says what the settlement mark does and does not do, and refuses to act without a fresh sign-in', async () => {
    mount()
    // The invoice number sits in the settle form's option text beside its amount.
    expect(await screen.findByText(/LH-2026-000001/)).toBeTruthy()
    expect(screen.getByText(/ends overdue counting/)).toBeTruthy()
    expect(screen.getByText(/no provider call/)).toBeTruthy()
    expect(screen.getByText(/I signed in again/)).toBeTruthy()
  })

  it('says a pending claim changes nothing, and shows the claim with its evidence', async () => {
    mount()
    expect(await screen.findByText('EG-TAX-1')).toBeTruthy()
    expect(screen.getByText(/applies only after verification/)).toBeTruthy()
    expect(screen.getByText(/invoices charge tax as usual/)).toBeTruthy()
    expect(screen.getByText(/letter-2026-01\.pdf/)).toBeTruthy()
  })

  it('refuses by naming the fields an invoice law requires and this block is missing', async () => {
    mount()
    expect(await screen.findByText(/Invoice generation refuses/)).toBeTruthy()
    expect(screen.getByText(/legalName, address/)).toBeTruthy()
  })

  it('shows a configured seller block verbatim, non-Latin legal name included', async () => {
    seller = sellerConfigured
    mount()
    expect(await screen.findByText(/شركة التعلّم المحدودة/)).toBeTruthy()
    expect(screen.getByText(/CR-12345/)).toBeTruthy()
  })
})
