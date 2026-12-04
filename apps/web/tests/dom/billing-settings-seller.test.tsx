/**
 * The seller block on `/settings/billing` (SEL-001, B1).
 *
 * An invoice cannot be numbered while any of the four seller fields is empty, so this section is the
 * only place they are filled in. The test covers the empty state (which fields are missing, said in
 * words), the save (four writes through the settings path, not a new endpoint) and the complete
 * state (the block is whole, and the line says a correction applies to invoices issued from now on).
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

import { BillingSettings } from '../../src/components/BillingSettings'

const WORKSPACE = 'ws-seller-1'

const settings = {
  workspaceId: WORKSPACE,
  currency: 'EGP',
  timeZone: 'Africa/Cairo',
  currencyEditable: false,
  invoiceCount: 2,
}

const registry = (values: { key: string; value: string }[]) => ({ values })

const mount = async (seller: { key: string; value: string }[]) => {
  apiGet.mockImplementation(async (path: string) =>
    path === '/api/billing/settings' ? settings : registry(seller),
  )
  render(<BillingSettings />)
  await waitFor(() => expect(screen.getByText('The seller block')).toBeTruthy())
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
  apiSend.mockReset()
  apiSend.mockResolvedValue({})
  window.localStorage.setItem('pages-active-workspace', WORKSPACE)
})

describe('the seller block on the billing settings page', () => {
  it('says which fields are missing, in words, and offers nothing to save until something changes', async () => {
    await mount([])

    expect(
      screen.getByText(
        'Numbering is refused until all four are present: Legal name, Registered address, Registration or tax number, Contact line',
      ),
    ).toBeTruthy()
    const save = screen.getByRole('button', { name: 'Save the seller block' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    expect(screen.queryByText(/^The seller block is complete/)).toBeNull()
  })

  it('writes each changed field through the settings path, not a new endpoint', async () => {
    await mount([])

    fireEvent.change(screen.getByLabelText('Legal name'), { target: { value: 'Agono Ltd' } })
    fireEvent.change(screen.getByLabelText('Registered address'), {
      target: { value: '12 Nile Street, Cairo' },
    })
    fireEvent.change(screen.getByLabelText('Registration or tax number'), {
      target: { value: 'CR-4411' },
    })
    fireEvent.change(screen.getByLabelText('Contact line'), {
      target: { value: 'billing@agono.example' },
    })

    const save = screen.getByRole('button', { name: 'Save the seller block' }) as HTMLButtonElement
    expect(save.disabled).toBe(false)
    fireEvent.click(save)

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(4))
    for (const [path, method, body] of apiSend.mock.calls as [string, string, unknown][]) {
      expect(path).toBe('/api/admin/settings')
      expect(method).toBe('PATCH')
      expect(body).toMatchObject({ workspaceId: WORKSPACE })
    }
    expect(
      (apiSend.mock.calls as [string, string, unknown][]).map(
        ([, , body]) => (body as { key: string }).key,
      ),
    ).toEqual([
      'billingSellerLegalName',
      'billingSellerAddress',
      'billingSellerRegistration',
      'billingSellerContact',
    ])
    await waitFor(() => expect(screen.getByText('The seller block was saved.')).toBeTruthy())
  })

  it('shows the block as complete, and says a correction applies to invoices issued from now on', async () => {
    await mount([
      { key: 'billingSellerLegalName', value: 'Agono Ltd' },
      { key: 'billingSellerAddress', value: '12 Nile Street, Cairo' },
      { key: 'billingSellerRegistration', value: 'CR-4411' },
      { key: 'billingSellerContact', value: 'billing@agono.example' },
    ])

    expect(screen.getByText('The seller block is complete: Agono Ltd')).toBeTruthy()
    expect(
      screen.getByText(
        'A correction applies to invoices issued from now on. An invoice already issued keeps what it was issued with.',
      ),
    ).toBeTruthy()
    // The currency stays read-only once an invoice exists; the seller block does not change that.
    expect((screen.getByLabelText('Billing currency') as HTMLInputElement).disabled).toBe(true)
  })
})
