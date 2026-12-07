/**
 * The hand settlement panel without a proof step (B3, #3127).
 *
 * Step-up came out of 0.1: nothing in this tree can verify a credential, so a gate in front of a
 * money write could only ever refuse it. This test holds the consequence on the screen: the panel
 * reads nothing on mount, offers no proof field and no "prove it is you" block, and the mark is one
 * click away once the owner ticks the explicit yes the route requires.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { BillingSettlePanel, type SettleRow } from '../../src/components/BillingSettlePanel'

const money = (minor: number, currency: string | null) => `${(minor / 100).toFixed(2)} ${currency}`
const open: SettleRow = {
  number: 'INV-2026-0001',
  invoiceId: 'inv_1',
  kind: 'invoice',
  currency: 'USD',
  amountMinor: 1000,
  handSettledOn: null,
  paymentState: { state: 'overdue', daysOverdue: 12 },
}

const mount = () => {
  render(
    <BillingSettlePanel
      workspaceId="ws1"
      locale="en"
      rows={[open]}
      money={money}
      onChanged={vi.fn()}
    />,
  )
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
})

describe('a hand settlement with no proof step', () => {
  it('reads nothing on mount, because there is no decision to arm', () => {
    mount()
    expect(apiGet).not.toHaveBeenCalled()
    expect(screen.queryByText('Prove it is you before this is recorded')).toBeNull()
    expect(screen.queryByLabelText('Password or code')).toBeNull()
  })

  it('marks the invoice on the explicit yes alone, and never calls the proof route', async () => {
    mount()
    fireEvent.click(screen.getByRole('checkbox'))
    const mark = screen.getByRole('button', { name: 'Mark as settled' }) as HTMLButtonElement
    expect(mark.disabled).toBe(false)
    fireEvent.click(mark)
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        '/api/billing/settlements',
        'POST',
        expect.objectContaining({ action: 'mark', invoiceId: 'inv_1' }),
      ),
    )
    expect(apiSend.mock.calls.some(([path]) => path === '/api/auth/step-up')).toBe(false)
  })

  it('still waits for the explicit yes', () => {
    mount()
    const mark = screen.getByRole('button', { name: 'Mark as settled' }) as HTMLButtonElement
    expect(mark.disabled).toBe(true)
    expect(
      screen.getByText('I am the owner and the money for this invoice has arrived.'),
    ).toBeTruthy()
  })
})
