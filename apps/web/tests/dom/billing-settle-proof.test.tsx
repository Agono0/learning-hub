/**
 * The step-up gate in front of a hand settlement (B3, PRM-351).
 *
 * The route test proves the refusal; this proves the panel says the true thing about it: a mark
 * with no fresh proof shows the gate and a disabled button, the gate says a proof cannot be
 * verified yet instead of offering a field nothing can check, nothing is sent to
 * `/api/auth/step-up`, and with a proof the button is the one it always was.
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
  it('says a proof cannot be verified yet instead of collecting one it cannot check', async () => {
    await mount(false)

    expect(screen.getByText('Prove it is you before this is recorded')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox'))
    const mark = screen.getByRole('button', { name: 'Mark as settled' }) as HTMLButtonElement
    expect(mark.disabled).toBe(true)

    // The gate is where the proof form used to be, and it offers no field: there is nothing the
    // panel could send that the route would be able to check.
    expect(
      screen.getByText(
        'Proving it is you is not available in this build yet, so nothing was recorded and no attempt was counted.',
      ),
    ).toBeTruthy()
    expect(screen.queryByLabelText('Password or code')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Prove it is you' })).toBeNull()

    // Nothing was sent to the proof route, and the mark itself still waits for a proof.
    expect(apiSend.mock.calls.some(([path]) => path === '/api/auth/step-up')).toBe(false)
    expect(apiSend.mock.calls.some(([path]) => path === '/api/billing/settlements')).toBe(false)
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
