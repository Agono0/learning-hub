/**
 * The plan-change section, mounted the way the page mounts it.
 *
 * This is a behaviour test, not a rendering test. `BillingPanel` renders `PlanChangeSection`; here it is
 * mounted with no props and does its own reads through `@/lib/transport`, which is the only thing faked
 * because the route behind it is proved by `tests/billing-plan-change-price.test.ts`.
 *
 * What it proves: the section reads the asks and the limit list with the workspace it resolved, an ask
 * shows the price difference and the sentence that says the price is the current one, a member who
 * cannot decide gets the ask form with the limit, the plan, the reason and the send button, and an owner
 * gets approve and decline instead.
 *
 * What it does not prove: layout. There is no layout engine here, so overflow, Arabic direction and a
 * 360px screen are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const calls: { url: string; options: unknown }[] = []

const plans = {
  meters: [
    { limitKey: 'ai_requests_monthly' },
    { limitKey: 'published_pages' },
  ],
  plans: ['free', 'paid'],
}

const openAsk = {
  request: {
    id: 'r1',
    memberId: 'm1',
    limitKey: 'published_pages',
    reason: 'We ran out of pages this month',
    planTo: 'paid',
    state: 'open',
    createdAt: '2026-03-01T00:00:00Z',
    expiresAt: '2026-03-15T00:00:00Z',
    decisionNote: null,
  },
  facts: {
    currency: 'USD',
    currencyExponent: 2,
    priceDifferenceMinor: 1200,
    prorationMinor: null,
    nextInvoiceDate: null,
  },
  priceNotice: {
    key: 'plan_request.owner_price_caveat',
    text: 'This is the current price and it can change before you act.',
  },
}

let payload = {
  roles: { canAsk: ['member', 'admin'], canApprove: ['owner'] },
  canDecide: false,
  copy: {
    toMember: 'Your owner decides. You will see their answer here.',
    toOwner: 'The price shown is the current one and can change before you act.',
  },
  asks: [openAsk],
}

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string, options?: unknown) => {
    calls.push({ url, options })
    const bodies: Record<string, unknown> = {
      '/api/admin/workspaces': { workspaces: [{ id: 'ws-1' }] },
      '/api/billing/plans': plans,
      '/api/billing/plan-change': payload,
    }
    return Promise.resolve(bodies[url] ?? {})
  },
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

// Imported after the mock so the section picks up the faked transport.
import { PlanChangeSection } from '@/components/billing/PlanChangeSection'

beforeEach(() => {
  calls.length = 0
  payload = {
    ...payload,
    canDecide: false,
    asks: [openAsk],
  }
})

function mount() {
  // The section resolves its workspace through the shared cache, so the mount needs the provider the
  // app's own Providers gives it. A fresh client per mount keeps one test's answers out of the next.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PlanChangeSection locale="en" />
    </QueryClientProvider>,
  )
}

describe('the plan-change section mounted as the page mounts it', () => {
  it('reads the asks and the limit list with the workspace the mount resolved', async () => {
    mount()
    await screen.findByText('We ran out of pages this month')
    const urls = calls.map((c) => c.url)
    expect(urls).toContain('/api/billing/plan-change')
    expect(urls).toContain('/api/billing/plans')
    for (const call of calls.filter((c) => c.url.startsWith('/api/billing/'))) {
      expect(call.options).toMatchObject({ workspaceId: 'ws-1' })
    }
  })

  it('shows the price difference and the sentence that says it is the current price', async () => {
    mount()
    expect(await screen.findByText(/Price difference: \$12\.00/)).toBeTruthy()
    // The money formatter already names the currency; the sentence must not print the code again.
    expect(screen.queryByText(/12\.00 USD/)).toBeNull()
    expect(
      screen.getByText('This is the current price and it can change before you act.'),
    ).toBeTruthy()
  })

  it('gives a member the ask form: the limit, the plan, the reason and the send button', async () => {
    mount()
    expect(await screen.findByText('Ask the owner for a bigger plan')).toBeTruthy()
    expect(screen.getByText('The limit that blocked you')).toBeTruthy()
    expect(screen.getByText('The plan that lifts it')).toBeTruthy()
    expect(screen.getByText('One line on why you need it')).toBeTruthy()
    expect(screen.getByText('Send the ask')).toBeTruthy()
    // An asker is not offered the owner's decision.
    expect(screen.queryByText('Approve')).toBeNull()
  })

  it('gives an owner the decision and no ask form', async () => {
    payload = { ...payload, canDecide: true }
    mount()
    expect(await screen.findByText('Approve')).toBeTruthy()
    expect(screen.getByText('Decline')).toBeTruthy()
    expect(screen.queryByText('Send the ask')).toBeNull()
  })

  it('prints the lapse date as a date, not as a raw ISO string', async () => {
    mount()
    await screen.findByText('We ran out of pages this month')
    // The stored value is 2026-03-15T00:00:00Z; a person must never read that.
    expect(screen.queryByText(/2026-03-15T/)).toBeNull()
    expect(screen.getByText(/Mar 15, 2026|15 Mar 2026/)).toBeTruthy()
  })

  it('says nobody has asked rather than showing an empty list', async () => {
    payload = { ...payload, asks: [] }
    mount()
    expect(await screen.findByText('Nobody has asked for a different plan.')).toBeTruthy()
  })
})
