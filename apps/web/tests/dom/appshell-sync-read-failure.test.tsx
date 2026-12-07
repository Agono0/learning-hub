/**
 * The shell's sync control takes its state from GET /api/sync. A failed read left `configured` false,
 * so the control claimed sync was not set up and pressing it went to /backup to set up sync the
 * person may already have - a claim and an act built from no answer. These hold the state the
 * control is drawn from: a failed read is reported as a failed read, and pressing the control reads
 * again instead of routing. The label itself uses the same flag (`shell.sync.unknown`); the shell
 * cannot be mounted in a render harness, so it is asserted at the hook.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn(), push: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: stub.push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(''),
}))
import { useQuickCloudSync } from '../../src/components/AppShell'

function Probe() {
  const sync = useQuickCloudSync()
  return (
    <div>
      <span data-testid="state">
        {sync.readFailed ? 'read-failed' : sync.configured ? 'configured' : 'not-configured'}
      </span>
      <button type="button" onClick={sync.trigger}>
        press
      </button>
    </div>
  )
}

/** Only the sync config read varies here. */
function serve(syncRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/sync')) return syncRead()
    return {}
  })
  stub.send.mockResolvedValue({})
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.push.mockReset()
})

describe('the shell sync state on a failed read', () => {
  it('reports the read as failed instead of reporting no provider', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    mount()

    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('read-failed'))
    expect(screen.getByTestId('state').textContent).not.toBe('not-configured')
  })

  it('reads again on press instead of sending the person to set sync up', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return { ok: true, sync: { provider: 'dropbox' } }
    })
    mount()

    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('read-failed'))
    screen.getByRole('button', { name: 'press' }).click()

    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('configured'))
    expect(stub.push).not.toHaveBeenCalled()
  })

  it('reports the configured state when the read answers', async () => {
    serve(async () => ({ ok: true, sync: { provider: 'dropbox' } }))
    mount()

    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('configured'))
  })
})
