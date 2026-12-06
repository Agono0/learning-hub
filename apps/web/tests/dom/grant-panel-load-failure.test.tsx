/**
 * A failed grant read is not the end of the panel (#2444, item 4).
 *
 * The query had `retry: false`, so a transient failure was never attempted again, and the warning
 * that replaced the list carried no action: the only way forward was a reload. The panel now
 * distinguishes the failed read from "no data yet", retries the read itself, and offers a control
 * that issues it again.
 *
 * On main this fails for the right reason: there is no retry control, so the click target does not
 * exist and the second read is never issued.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { AccessGrantPanel } from '../../src/components/access/AccessGrantPanel'

let grantsState: 'fail' | 'ok'

const grantUrls = () =>
  stub.get.mock.calls.map((call) => String(call[0])).filter((url) => url.includes('workspace-grants'))

beforeEach(() => {
  window.localStorage.clear()
  grantsState = 'fail'
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: 'ws-1' }] })
    return grantsState === 'fail'
      ? Promise.reject(new Error('500'))
      : Promise.resolve({
          workspaceName: 'Workspace',
          grants: [],
          summary: { total: 0, live: 0, expired: 0 },
        })
  })
})
afterEach(cleanup)

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <AccessGrantPanel />
    </QueryClientProvider>,
  )
}

describe('AccessGrantPanel load failure', () => {
  it('says the read failed, with a retry, instead of a warning and no way forward', async () => {
    renderPanel()

    expect(await screen.findByText('grantPanel.failed')).toBeTruthy()
    expect(screen.getByText('grantPanel.retry')).toBeTruthy()
    expect(screen.queryByText('grantPanel.noWorkspace')).toBeNull()
  })

  it('issues the read again when the retry is pressed', async () => {
    renderPanel()

    const retry = await screen.findByText('grantPanel.retry')
    const before = grantUrls().length
    grantsState = 'ok'
    fireEvent.click(retry)

    await waitFor(() => expect(grantUrls().length).toBe(before + 1))
    await waitFor(() => expect(screen.queryByText('grantPanel.failed')).toBeNull())
  })
})
