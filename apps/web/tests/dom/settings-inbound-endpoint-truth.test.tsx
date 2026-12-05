/**
 * Two truthfulness defects on the inbound endpoints panel (spec 14.6 WHK-007).
 *
 * 1. A call with no recorded status was reported as "ok": the row read `ep.lastStatus ?? 'ok'`, so
 *    the page asserted an outcome it had never read.
 * 2. `setFailed(true)` was never reset, so one failed read left the danger banner up for the rest
 *    of the session, reporting a fault the page had already recovered from.
 *
 * What this proves: an unrecorded outcome says so rather than saying ok, and a read that succeeds
 * after a failed one clears the banner. What it does not prove: styling.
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

const called = {
  id: 'ep1',
  workspaceId: 'w1',
  label: 'Billing relay',
  scheme: 'path' as const,
  enabled: true,
  lastCalledAt: Date.UTC(2026, 10, 1, 9, 30),
  lastStatus: null,
  createdAt: 1,
}

const BANNER = 'The request could not be completed'

afterEach(() => {
  cleanup()
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('inbound endpoint rows', () => {
  it('says the outcome was not recorded instead of claiming ok', async () => {
    api.list.mockResolvedValue([called])
    render(<InboundEndpointsPanel />)
    expect(await screen.findByText(/outcome not recorded/)).toBeTruthy()
    expect(screen.queryByText(/last call .*, ok$/)).toBeNull()
  })

  it('clears the failure banner when a later read succeeds', async () => {
    api.list.mockRejectedValueOnce(new Error('read failed')).mockResolvedValue([])
    api.create.mockResolvedValue({
      endpoint: called,
      pathToken: 'tok1',
      secret: null,
    })
    render(<InboundEndpointsPanel />)
    await screen.findByText(BANNER)

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Billing relay' } })
    const create = screen.getByRole('button', { name: 'Create endpoint' }) as HTMLButtonElement
    await waitFor(() => expect(create.disabled).toBe(false))
    fireEvent.click(create)

    await waitFor(() => expect(screen.queryByText(BANNER)).toBeNull())
  })
})
