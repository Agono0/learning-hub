/**
 * The one-time inbound address (spec 14.6 WHK-007).
 *
 * The panel printed `/api/hooks/<token>`: no origin, so it could not be pasted into another
 * service, and no way to copy it, so a secret had to be transcribed by hand from a screen that
 * never shows it again. The row stores a hash of the token (`pathTokenHash`), so this moment is
 * the only time the value exists in readable form.
 *
 * What this proves: the address is rendered with its origin, the copy control puts that same full
 * address on the clipboard, and the panel says it is shown once. What it does not prove: styling.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  rotate: vi.fn(),
  setEnabled: vi.fn(),
  test: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('@/lib/webhooks-api', () => ({ inboundWebhooksApi: api }))
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] }),
}))

import { InboundEndpointsPanel } from '@/components/settings/InboundEndpointsPanel'

const writeText = vi.fn(() => Promise.resolve())

afterEach(() => {
  cleanup()
  Object.values(api).forEach((fn) => fn.mockReset())
  writeText.mockClear()
})

describe('the one-time inbound address', () => {
  it('shows the full address with its origin, copies it, and says it is shown once', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    api.list.mockResolvedValue([])
    api.create.mockResolvedValue({
      endpoint: {
        id: 'ep1',
        workspaceId: 'w1',
        label: 'Billing relay',
        scheme: 'path',
        enabled: true,
        lastCalledAt: null,
        lastStatus: null,
        createdAt: 1,
      },
      pathToken: 'tok123',
      secret: null,
    })

    render(<InboundEndpointsPanel />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Billing relay' } })
    // The button stays disabled until the workspace list has arrived.
    const create = screen.getByRole('button', { name: 'Create endpoint' }) as HTMLButtonElement
    await waitFor(() => expect(create.disabled).toBe(false))
    fireEvent.click(create)

    const expected = `${window.location.origin}/api/hooks/tok123`
    const address = await screen.findByText(expected)
    expect(address.textContent).toBe(expected)
    expect(screen.getByText(/shown once/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Copy address' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expected))
    await screen.findByRole('button', { name: 'Copied' })
  })
})
