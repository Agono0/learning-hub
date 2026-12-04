/**
 * The step-up gate in front of a hand settlement (B3, PRM-351).
 *
 * The route test proves the refusal; this proves the panel asks for the proof before the request
 * instead of letting a person press a button that can only fail: a mark with no fresh proof shows
 * the proof form and a disabled button, the proof goes to `/api/auth/step-up` for the settlement
 * action alone, and with a proof the button is the one it always was.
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

const decision = (allowed: boolean) => ({
  action: 'billing.settle',
  required: true,
  allowed,
  reason: allowed ? null : ('no_proof' as const),
  minutesLeft: allowed ? 5 : null,
  lockedUntil: null,
  attemptsLeft: 3,
})

const mount = async (allowed: boolean) => {
  apiGet.mockResolvedValue({
    stepUp: {
      sessionId: 'session-1',
      settle: decision(allowed),
      reverse: { ...decision(false), action: 'billing.reverse' },
    },
  })
  render(
    <BillingSettlePanel
      workspaceId="ws1"
      locale="en"
      rows={[open]}
      money={money}
      onChanged={vi.fn()}
    />,
  )
  await waitFor(() =>
    expect(apiGet).toHaveBeenCalledWith('/api/billing/settlements', {
      workspaceId: 'ws1',
      invoiceId: 'inv_1',
    }),
  )
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
})

describe('the proof gate on a hand settlement', () => {
  it('asks for the proof before the mark, and sends it for billing.settle alone', async () => {
    await mount(false)

    expect(screen.getByText('Prove it is you before this is recorded')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox'))
    const mark = screen.getByRole('button', { name: 'Mark as settled' }) as HTMLButtonElement
    expect(mark.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('How do you want to prove it'), {
      target: { value: 'password' },
    })
    fireEvent.change(screen.getByLabelText('Password or code'), {
      target: { value: 'correct-horse' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Prove it is you' }))

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend).toHaveBeenCalledWith('/api/auth/step-up', 'POST', {
      sessionId: 'session-1',
      action: 'billing.settle',
      method: 'password',
      outcome: 'success',
    })
    // The mark itself was not sent: the proof comes first.
    expect(
      (apiSend.mock.calls as [string][]).some(([path]) => path === '/api/billing/settlements'),
    ).toBe(false)
  })

  it('offers the mark as it always was once a fresh proof exists', async () => {
    await mount(true)

    expect(screen.queryByText('Prove it is you before this is recorded')).toBeNull()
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
  })
})
