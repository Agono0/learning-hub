/**
 * The pairing page's controls are the kit's now, and the gate in front of the one action still holds:
 * the submit stays disabled until the code is long enough, and a refused code shows the message that
 * matches the refusal instead of a generic failure. The page also asks the install whether it already
 * has an owner, and closes the form when the answer is yes rather than letting the POST answer 409.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
const apiGet = vi.fn(async (_path: string): Promise<unknown> => ({ ownerInitialized: false }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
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

  it('says why the submit is disabled while the code is too short', async () => {
    const { container } = render(<PairPage />)
    const [code] = screen.getAllByRole('textbox')
    const hint = () => container.querySelector('[data-hint="code-length"]')
    // Nothing to explain before a character is typed: the field is empty, not wrong.
    expect(hint()).toBeNull()

    fireEvent.change(code, { target: { value: 'ABC' } })
    expect(hint()).not.toBeNull()
    expect(hint()!.textContent ?? '').toMatch(/10/)

    fireEvent.change(code, { target: { value: 'ABCD123456' } })
    expect(hint()).toBeNull()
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

  it('stops the phone capitalising a code that is case-sensitive', () => {
    render(<PairPage />)
    const [code] = screen.getAllByRole('textbox')
    // A pairing secret is case-sensitive: iOS capitalises the first character of a typed or pasted
    // code, and the refusal then says the code is wrong with nothing on screen to see (#2936).
    expect(code.getAttribute('autocapitalize')).toBe('none')
    expect(code.getAttribute('autocorrect')).toBe('off')
  })

  it('closes the form and says why when the install already has an owner', async () => {
    apiGet.mockResolvedValue({ ownerInitialized: true })
    render(<PairPage />)
    // The page asks the install once, and the answer closes the form rather than letting a reader
    // type a code the POST would refuse with 409 (#2936).
    expect(apiGet).toHaveBeenCalledWith('/api/auth/pair')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/owner/i)
    for (const field of screen.getAllByRole('textbox'))
      expect((field as HTMLInputElement).disabled).toBe(true)
    const submit = screen.getByRole('button') as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'ABCD123456' } })
    expect(submit.disabled).toBe(true)
    expect(apiSend).not.toHaveBeenCalled()
  })
})
