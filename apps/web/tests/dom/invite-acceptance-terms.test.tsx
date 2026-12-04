/**
 * TOU-001 on the invite screen: the first accept attempt is refused with `terms_required` and the
 * owner's terms, the screen then shows the terms with an unchecked box, the accept button stays
 * disabled until the box is ticked, and the retry sends acceptTerms true and lands on the welcome page.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { HubApiError } from '../../src/lib/transport'
import { InviteAcceptance } from '../../src/components/InviteAcceptance'

describe('invite acceptance terms checkbox', () => {
  beforeEach(() => {
    cleanup()
    push.mockReset()
    apiGet.mockReset()
    apiSend.mockReset()
    apiGet.mockResolvedValue({
      state: 'acceptable',
      workspaceName: 'Team',
      role: 'editor',
      inviterName: 'Sam',
      email: 'a@b.test',
      expiresAt: '2027-01-01T00:00:00Z',
    })
  })

  it('shows the terms after a terms_required refusal and gates the retry on the checkbox', async () => {
    apiSend.mockRejectedValueOnce(
      new HubApiError(
        409,
        'terms required',
        { terms: { version: 3, text: 'No sharing outside.' } },
        'terms_required',
      ),
    )
    apiSend.mockResolvedValueOnce({})
    render(<InviteAcceptance token="tok 1" />)
    const accept = await screen.findByRole('button')
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(accept)
    expect(await screen.findByText('No sharing outside.')).toBeTruthy()
    const box = screen.getByRole('checkbox') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect((screen.getAllByRole('button')[0] as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(box)
    const button = screen.getAllByRole('button')[0] as HTMLButtonElement
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2))
    expect((apiSend.mock.calls[1]![2] as { acceptTerms: boolean }).acceptTerms).toBe(true)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/shared/welcome?token=tok%201'))
  })
})
