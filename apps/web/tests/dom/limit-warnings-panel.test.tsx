/**
 * The limit warnings panel on /settings/admin (WS-2): it shows the numbers the refusal uses, the
 * honest ways forward, and sends a dismissal to the one route. It never blocks anything itself.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn()
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...args),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { LimitWarningsPanel } from '../../src/components/admin/LimitWarningsPanel'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${JSON.stringify(params)}` : key

const row = (over: Record<string, unknown> = {}) => ({
  limitKey: 'published_pages',
  limitLabel: 'Published pages',
  state: 'at-limit',
  used: 5,
  limit: 5,
  fraction: 1,
  message: '',
  waysForward: ['upgrade', 'reduce'],
  notify: true,
  ...over,
})

describe('limit warnings panel', () => {
  beforeEach(() => {
    apiGet.mockReset()
    apiSend.mockClear()
  })
  afterEach(cleanup)

  it('shows both numbers and the ways forward for a reached limit', async () => {
    apiGet.mockResolvedValue({
      warnings: [row(), row({ limitKey: 'workspace_seats', used: 1, limit: 1 })],
    })
    render(<LimitWarningsPanel workspaceId="w1" t={t} />)
    await waitFor(() => expect(screen.getByText(/s6e\.limits\.pages: 5 \/ 5/)).toBeTruthy())
    expect(screen.getAllByText('s6e.limits.at')).toHaveLength(2)
    expect(screen.getAllByText('s6e.limits.way.upgrade')).toHaveLength(2)
    expect(screen.getAllByText('s6e.limits.way.reduce')).toHaveLength(2)
  })

  it('hides a limit that is not near', async () => {
    apiGet.mockResolvedValue({ warnings: [row({ state: 'ok', used: 1, fraction: 0.2 })] })
    render(<LimitWarningsPanel workspaceId="w1" t={t} />)
    await waitFor(() => expect(screen.getByText('s6e.limits.none')).toBeTruthy())
  })

  it('sends the dismissal to the route and stops asking', async () => {
    apiGet.mockResolvedValue({ warnings: [row()] })
    render(<LimitWarningsPanel workspaceId="w1" t={t} />)
    fireEvent.click(await screen.findByText('s6e.limits.dismiss'))
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend.mock.calls[0]?.[0]).toBe('/api/admin/limit-warnings')
    expect(apiSend.mock.calls[0]?.[1]).toBe('POST')
    await waitFor(() => expect(screen.queryByText('s6e.limits.dismiss')).toBeNull())
  })

  it('says the read failed, not that the reader may not see it', async () => {
    apiGet.mockRejectedValue(new Error('forbidden'))
    render(<LimitWarningsPanel workspaceId="w1" t={t} />)
    // A failed read is not a refusal: telling a member they lack permission when the truth is that
    // a fetch broke is the defect this panel is written against.
    await waitFor(() => expect(screen.getByText('security.readFailed')).toBeTruthy())
    expect(screen.getByText('security.readFailed.retry')).toBeTruthy()
    expect(screen.queryByText('security.adminOnly')).toBeNull()
  })
})
