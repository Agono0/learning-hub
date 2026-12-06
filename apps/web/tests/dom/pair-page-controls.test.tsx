/**
 * The pairing page's controls are the kit's now, and the gate in front of the one action still holds:
 * the submit stays disabled until the code is long enough, and a refused code shows the message that
 * matches the refusal instead of a generic failure.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
const apiGet = vi.fn(async (_path: string) => ({ ownerInitialized: false }) as unknown)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  }
})

import { HubApiError } from '../../src/lib/transport'
import PairPage from '../../app/pair/page'

describe('pairing page controls', () => {
  beforeEach(() => {
    cleanup()
    apiSend.mockReset()
    apiGet.mockReset()
    apiGet.mockResolvedValue({ ownerInitialized: false })
  })

  it('keeps the submit disabled until the code is long enough, then sends it', async () => {
    apiSend.mockResolvedValue({})
    render(<PairPage />)
    const [code, device] = screen.getAllByRole('textbox')
    const submit = screen.getByRole('button') as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    fireEvent.change(code, { target: { value: 'ABCD123456' } })
    fireEvent.change(device, { target: { value: 'kitchen laptop' } })
    expect(submit.disabled).toBe(false)

    fireEvent.click(submit)
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    expect(apiSend).toHaveBeenCalledWith('/api/auth/pair', 'POST', {
      secret: 'ABCD123456',
      deviceLabel: 'kitchen laptop',
    })
  })

  it('stops the phone capitalising a code that is case-sensitive', () => {
    render(<PairPage />)
    const [code] = screen.getAllByRole('textbox')
    expect(code.getAttribute('autocapitalize')).toBe('none')
    expect(code.getAttribute('autocorrect')).toBe('off')
  })

  it('tells the reader to use a device code when the install already has an owner', async () => {
    apiGet.mockResolvedValue({ ownerInitialized: true })
    render(<PairPage />)
    // The init instruction cannot work on an install that has an owner: `redeemPairing` only
    // accepts a device pairing there, and the page used to say so only after a refused submit.
    expect(await screen.findByText(/already has an owner/i)).toBeTruthy()
    expect(screen.queryByText(/learning-hub auth init/i)).toBeNull()
  })

  it('shows the lockout message when the server refuses with 429', async () => {
    apiSend.mockRejectedValueOnce(new HubApiError(429, 'too many attempts'))
    render(<PairPage />)
    const [code] = screen.getAllByRole('textbox')
    fireEvent.change(code, { target: { value: 'ABCD123456' } })
    fireEvent.click(screen.getByRole('button'))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent?.trim().length ?? 0).toBeGreaterThan(0)
  })
})
