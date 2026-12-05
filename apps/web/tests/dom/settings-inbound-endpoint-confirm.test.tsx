/**
 * Rotate and delete on an inbound endpoint ask first (spec 14.6 WHK-007).
 *
 * Both actions kill an address the moment they run: a rotation replaces it and shows the new one
 * once, a deletion stops it answering. Neither had a confirmation, while the sibling panel on the
 * same page keeps one. The dialog has to name the endpoint and say what stops working, because the
 * reader is about to break an integration and "are you sure" does not tell them what.
 *
 * What this proves: the button opens the dialog and does not call the API, the dialog names the
 * endpoint, and confirming calls the API once. What it does not prove: any styling.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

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

const endpoint = {
  id: 'ep1',
  label: 'Billing relay',
  scheme: 'path' as const,
  enabled: true,
  lastCalledAt: null,
  lastStatus: null,
}

afterEach(() => {
  cleanup()
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('inbound endpoint rotate and delete', () => {
  it('asks before deleting, naming the endpoint, and calls remove once on confirm', async () => {
    api.list.mockResolvedValue([endpoint])
    api.remove.mockResolvedValue({})
    render(<InboundEndpointsPanel />)

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('Billing relay')
    expect(dialog.textContent).toMatch(/stops answering immediately/)
    expect(api.remove).not.toHaveBeenCalled()

    // The row's button and the dialog's confirm share a label, so the click is scoped to the dialog.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(api.remove).toHaveBeenCalledTimes(1))
    expect(api.remove).toHaveBeenCalledWith('ep1', 'w1')
  })

  it('asks before rotating and says the old address stops working', async () => {
    api.list.mockResolvedValue([endpoint])
    api.rotate.mockResolvedValue({ pathToken: 'abc', secret: null })
    render(<InboundEndpointsPanel />)

    fireEvent.click(await screen.findByRole('button', { name: 'Rotate address' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('Billing relay')
    expect(dialog.textContent).toMatch(/starts failing/)
    expect(api.rotate).not.toHaveBeenCalled()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Rotate address' }))
    await waitFor(() => expect(api.rotate).toHaveBeenCalledTimes(1))
    expect(api.rotate).toHaveBeenCalledWith('ep1', 'w1')
  })
})
