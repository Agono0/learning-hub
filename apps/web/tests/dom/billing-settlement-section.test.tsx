/**
 * The hand-settlement section, mounted the way the page mounts it.
 *
 * This is a behaviour test, not a rendering test. `SettlementsSection` is mounted with no props and
 * does its own reads through `@/lib/transport`, which is the only thing faked because the route
 * behind it is proved by `tests/billing-settle-by-hand.test.ts`.
 *
 * What it proves: the payment state is printed with its value and never as a bare label, and the
 * remove button that is greyed out says which requirement it is waiting for, in the order the form
 * asks for them (the invoice, then the fresh sign-in, then the reason).
 *
 * What it does not prove: layout. There is no layout engine here, so overflow, Arabic direction and
 * a 360px screen are owed to a run that takes real pictures of the page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const calls: { url: string; options: unknown }[] = []

const invoices = {
  invoices: [
    {
      id: 'inv-1',
      number: 'INV-2026-001',
      status: 'issued',
      totalMinor: 120000,
      currency: 'USD',
      currencyExponent: 2,
      issuedAt: '2026-03-01T00:00:00Z',
    },
  ],
}

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string, options?: unknown) => {
    calls.push({ url, options })
    const bodies: Record<string, unknown> = {
      '/api/admin/workspaces': { workspaces: [{ id: 'ws-1' }] },
      '/api/billing/invoices': invoices,
    }
    return Promise.resolve(bodies[url] ?? {})
  },
  apiSend: () => Promise.resolve({ state: { payState: 'hand-settled' } }),
  HubApiError: class extends Error {},
}))

// Imported after the mock so the section picks up the faked transport.
import { SettlementsSection } from '@/components/billing/SettlementsSection'

beforeEach(() => {
  calls.length = 0
})

function mount() {
  // The section resolves its workspace through the shared cache, so the mount needs the provider the
  // app's own Providers gives it. A fresh client per mount keeps one test's answers out of the next.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SettlementsSection locale="en" />
    </QueryClientProvider>,
  )
}

const REASON_HINT = 'Write why the mark is being removed: that reason is what enables this button.'
const REAUTH_HINT = 'Sign in again above to confirm this billing change, then this button works.'

function removeButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Remove the mark' }) as HTMLButtonElement
}

describe('the hand-settlement section mounted as the page mounts it', () => {
  it('prints the payment state with its value, never as a bare label', async () => {
    mount()
    await screen.findByText(/INV-2026-001/)

    // Nothing is known about the payment state yet, so the section says nothing about it: a label
    // with no value under it reads as a value that failed to arrive.
    expect(screen.queryByText('Payment state')).toBeNull()

    fireEvent.click(screen.getByLabelText('I signed in again to confirm this billing change'))
    fireEvent.click(screen.getByRole('button', { name: 'Mark settled' }))

    expect(await screen.findByText('Payment state: Settled by hand')).toBeTruthy()
    expect(screen.queryByText('Payment state')).toBeNull()
  })

  it('says which requirement the remove button is waiting for, in form order', async () => {
    mount()
    await screen.findByText(/INV-2026-001/)

    // The invoice is chosen for them, so the first unmet requirement is the fresh sign-in.
    expect(removeButton().disabled).toBe(true)
    expect(screen.getByText(REAUTH_HINT)).toBeTruthy()

    fireEvent.click(screen.getByLabelText('I signed in again to confirm this billing change'))
    expect(removeButton().disabled).toBe(true)
    expect(screen.getByText(REASON_HINT)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Why the mark is being removed'), {
      target: { value: 'the transfer was returned by the bank' },
    })
    expect(removeButton().disabled).toBe(false)
    expect(screen.queryByText(REASON_HINT)).toBeNull()
    expect(screen.queryByText(REAUTH_HINT)).toBeNull()
  })
})
