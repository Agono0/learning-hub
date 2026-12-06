/**
 * The subscription panel on the billing screen (SUB-1).
 *
 * The route tests prove the payload; this proves the panel reads it: the one date line, the days
 * left, and a cancel button that posts the action - plus the proof form when the server refuses the
 * write, instead of a button that silently does nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

// The panel's own lane is not aggregated into the app catalogs yet (that is a shared-file edit),
// so the mock resolves the merged English plus this slice's lane, keyed the way the screen asks.
// The step-up lane rides along because the panel's proof block now says why no proof can be taken.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot')
  const pauseLane = await import('@learning-hub/core/i18n/catalogs/lanes/s6al-pause-notes')
  const stepUpLane = await import('@learning-hub/core/i18n/catalogs/lanes/l5-security-vault')
  const table: Record<string, string> = {
    ...(merged.en as Record<string, string>),
    ...lane.en,
    ...pauseLane.en,
    ...stepUpLane.en,
  }
  // The real translator, so plural messages read the way the screen states them.
  const { createTranslator } = await import('@learning-hub/core/i18n')
  return { useAppTranslator: () => createTranslator('en', { en: table }) }
})

import { SubscriptionSection } from '../../src/components/billing/SubscriptionSection'

// The panel's words come from the catalog, so these assertions read them from there instead of
// typing them. A test that types the sentence stays green after the sentence changes, which is
// what scripts/check-copy-literals.mjs exists to stop.
import { en as billingLane } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot'
import { en as pauseLane } from '@learning-hub/core/i18n/catalogs/lanes/s6al-pause-notes'
import { en as stepUpLane } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as billingLane20 } from '@learning-hub/core/i18n/catalogs/lanes/l20-billing'

/** A plural message's `other` branch, braces and `{slots}` intact. */
const otherBranch = (message: string): string | undefined => {
  const start = message.indexOf('other {')
  if (start < 0) return undefined
  let depth = 0
  for (let i = start + 'other '.length; i < message.length; i += 1) {
    if (message[i] === '{') depth += 1
    else if (message[i] === '}') {
      depth -= 1
      if (depth === 0) return message.slice(start + 'other {'.length, i)
    }
  }
  return undefined
}

/** One catalog sentence: a plural's `other` branch when `count` is given, then its `{slots}`. */
const copy = (
  table: Record<string, string>,
  key: string,
  slots: Record<string, string | number> = {},
): string => {
  let message = table[key]
  if (message === undefined) throw new Error(`no catalog entry for ${key}`)
  if (typeof slots.count === 'number') {
    const other = otherBranch(message)
    if (other !== undefined) message = other.split('#').join(String(slots.count))
  }
  for (const [name, value] of Object.entries(slots)) {
    if (name === 'count') continue
    message = message.split(`{${name}}`).join(String(value))
  }
  return message
}

const view = {
  workspaceId: 'ws-1',
  subscription: {
    planId: 'pro',
    state: 'active',
    billingPeriod: 'monthly',
    periodStart: '2026-01-15T00:00:00.000Z',
    periodEnd: '2026-02-15T00:00:00.000Z',
    renewalAt: '2026-02-15T00:00:00.000Z',
    cancelAtPeriodEnd: false,
    pauseUntil: null,
  },
  renewalOn: '2026-02-15T00:00:00.000Z',
  line: { key: 's6l.billing.renewsOn', date: '2026-02-15' },
  daysLeft: 14,
  paidFeaturesActive: true,
  renewalPaused: false,
  pause: { periods: [1, 2, 3], providerSupportsPause: false, note: null },
  stepUp: {
    action: 'billing.subscription',
    required: true,
    allowed: true,
    reason: null,
    sessionId: 's-1',
  },
  statement: null,
}

beforeEach(() => {
  apiGet.mockResolvedValue(view)
  apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

/** The panel reads through react-query, so every mount carries its own client: no cache shared
 * between tests, and no retry that would hide a refusal behind a second request. */
const mount = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  )

describe('the subscription panel', () => {
  it('states the renewal date and the days left from the row', async () => {
    mount(<SubscriptionSection />)
    await waitFor(() => expect(screen.getByTestId('subscription-line')).toBeTruthy())
    expect(screen.getByTestId('subscription-line').textContent).toContain(
      copy(billingLane, 's6l.billing.renewsOn', { date: '2026-02-15' }),
    )
    expect(screen.getByTestId('subscription-days-left').textContent).toContain(
      copy(billingLane, 's6l.billing.daysLeft', { count: 14 }),
    )
  })

  it('cancels through the route, not by rewriting the row on the screen', async () => {
    mount(<SubscriptionSection />)
    await waitFor(() =>
      expect(screen.getByText(copy(billingLane, 's6l.billing.cancel'))).toBeTruthy(),
    )
    fireEvent.click(screen.getByText(copy(billingLane, 's6l.billing.cancel')))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/billing/subscription', 'POST', {
        action: 'cancel',
      }),
    )
  })

  it('opens the proof gate and says why nothing can be sent', async () => {
    apiSend.mockRejectedValueOnce(
      Object.assign(new Error('Prove it is you'), {
        code: 'billing.subscription.step_up_required',
      }),
    )
    mount(<SubscriptionSection />)
    await waitFor(() =>
      expect(screen.getByText(copy(billingLane, 's6l.billing.cancel'))).toBeTruthy(),
    )
    fireEvent.click(screen.getByText(copy(billingLane, 's6l.billing.cancel')))
    await waitFor(() =>
      expect(screen.getAllByText(copy(billingLane, 's6l.billing.stepUp')).length).toBeGreaterThan(
        0,
      ),
    )
    // `stepup.unavailable` is the billing lane's sentence, not the step-up lane's: the panel reads
    // it from `l20-billing`, and the test was reading the lane that stopped carrying it.
    expect(screen.getByText(copy(billingLane20, 'stepup.unavailable'))).toBeTruthy()
    expect(apiSend.mock.calls.some(([path]) => path === '/api/auth/step-up')).toBe(false)
  })

  it('says no period is open instead of showing an empty date', async () => {
    apiGet.mockResolvedValue({
      ...view,
      subscription: null,
      line: null,
      daysLeft: null,
      statement: 's6l.billing.noRenewal',
    })
    mount(<SubscriptionSection />)
    await waitFor(() =>
      expect(screen.getByText(copy(billingLane, 's6l.billing.noRenewal'))).toBeTruthy(),
    )
  })

  it('states the retention line and the reminder day while paused', async () => {
    apiGet.mockResolvedValue({
      ...view,
      subscription: {
        ...view.subscription,
        state: 'paused',
        pauseUntil: '2026-03-15T00:00:00.000Z',
      },
      line: { key: 's6l.billing.pausedUntil', date: '2026-03-15' },
    })
    mount(<SubscriptionSection />)
    await waitFor(() => expect(screen.getByTestId('subscription-pause-retention')).toBeTruthy())
    expect(screen.getByTestId('subscription-pause-retention').textContent).toContain(
      copy(pauseLane, 's6al.billing.pauseRetention'),
    )
    expect(screen.getByTestId('subscription-pause-reminder').textContent).toBe(
      copy(pauseLane, 's6al.billing.pauseReminder', { count: 3, date: '2026-03-12' }),
    )
  })

  // A read that answers with no body at all - a gateway 200 with `{}`, a route that failed before
  // it built the view - leaves `subscription` and `line` undefined rather than null. The panel used
  // to check them with `=== null`, so it went on to `view.line.key` and threw, and the whole billing
  // screen landed in its error boundary: the browser shots caught it as "Something went wrong".
  it('states the no-renewal line when the read answers with no body', async () => {
    apiGet.mockResolvedValue({})
    mount(<SubscriptionSection />)
    await waitFor(() =>
      expect(screen.getByText(copy(billingLane, 's6l.billing.noRenewal'))).toBeTruthy(),
    )
    expect(screen.queryByTestId('subscription-line')).toBeNull()
  })
})
