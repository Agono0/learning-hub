/**
 * The settled-by-hand panel on /billing (spec 15.64): what it asks for in order, what it says a
 * switched-off button is waiting for, what it sends, and the removal path with its reason.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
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
const settled: SettleRow = {
  ...open,
  number: 'INV-2026-0002',
  invoiceId: 'inv_2',
  handSettledOn: '2026-12-02',
  paymentState: { state: 'paid', daysOverdue: 0 },
}
const creditNote: SettleRow = { ...open, number: 'CN-1', invoiceId: 'inv_3', kind: 'credit_note' }

const mount = (rows: SettleRow[], onChanged = vi.fn()) =>
  render(
    <BillingSettlePanel
      workspaceId="ws1"
      locale="en"
      rows={rows}
      money={money}
      onChanged={onChanged}
    />,
  )

beforeEach(() => {
  cleanup()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
})

describe('the settled-by-hand panel', () => {
  it('says what the mark does and does not do before the button', () => {
    mount([open])
    expect(screen.getByText(/tells no provider, changes no document/i)).toBeTruthy()
  })

  it('names what the button is waiting for, and sends nothing until the owner confirms', async () => {
    const onChanged = vi.fn()
    mount([open], onChanged)
    const button = screen.getByRole('button', { name: 'Mark as settled' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(screen.getByText('Tick the box to confirm.')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox'))
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend).toHaveBeenCalledWith(
      '/api/billing/settlements',
      'POST',
      expect.objectContaining({
        workspaceId: 'ws1',
        action: 'mark',
        invoiceId: 'inv_1',
        method: 'bank-transfer',
        confirmed: true,
      }),
    )
    await waitFor(() => expect(onChanged).toHaveBeenCalled())
    expect(screen.getByText('Marked as settled by hand.')).toBeTruthy()
  })

  it('shows the server refusal instead of swallowing it', async () => {
    apiSend.mockRejectedValueOnce(new Error('an invoice that is paid cannot be marked settled'))
    mount([open])
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Mark as settled' }))
    expect(await screen.findByText('an invoice that is paid cannot be marked settled')).toBeTruthy()
  })

  it('offers only unpaid invoices, never a credit note or a settled one', () => {
    mount([open, settled, creditNote])
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    expect(options.some((o) => o?.includes('INV-2026-0001'))).toBe(true)
    expect(options.some((o) => o?.includes('CN-1'))).toBe(false)
    expect(options.some((o) => o?.includes('INV-2026-0002'))).toBe(false)
  })

  it('says so when nothing is left to mark', () => {
    mount([settled])
    expect(screen.getByText('No unpaid invoice on this page to mark.')).toBeTruthy()
  })

  it('removes a mark only with a reason and a confirmation, and names what is missing', async () => {
    mount([settled])
    fireEvent.click(screen.getByRole('button', { name: 'Remove the mark' }))
    const go = screen.getByRole('button', { name: 'Remove mark' }) as HTMLButtonElement
    expect(go.disabled).toBe(true)
    expect(screen.getByText('Say why the mark is being removed.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Why is the mark being removed?'), {
      target: { value: 'The transfer bounced.' },
    })
    expect(screen.getByText('Tick the box to confirm.')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox'))
    expect(go.disabled).toBe(false)
    fireEvent.click(go)
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend).toHaveBeenCalledWith(
      '/api/billing/settlements',
      'POST',
      expect.objectContaining({
        action: 'reverse',
        invoiceId: 'inv_2',
        reason: 'The transfer bounced.',
        confirmed: true,
      }),
    )
  })
})
