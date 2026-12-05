/**
 * A failed grants read leaves a warning with no action and `retry: false` means it never retries on
 * its own, so the owner has no way back into the screen short of a reload.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn() }))

import { AccessGrantPanel } from '../../src/components/access/AccessGrantPanel'

const body = {
  workspaceName: 'Alpha',
  grants: [],
  summary: { total: 0, live: 0, expired: 0 },
}

function panel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <AccessGrantPanel />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.setItem('pages-active-workspace', 'w1')
  get.mockReset()
})
afterEach(cleanup)

describe('grants load failure', () => {
  it('offers a retry that loads the grants again', async () => {
    get.mockRejectedValueOnce({})
    panel()
    const failed = await screen.findByTestId('grant-panel-failed')
    expect(get).toHaveBeenCalledTimes(1)
    get.mockResolvedValueOnce(body)
    fireEvent.click(failed.querySelector('button') as HTMLButtonElement)
    expect(await screen.findByText(/Alpha/)).toBeTruthy()
    expect(screen.queryByTestId('grant-panel-failed')).toBeNull()
    expect(get).toHaveBeenCalledTimes(2)
  })
})
