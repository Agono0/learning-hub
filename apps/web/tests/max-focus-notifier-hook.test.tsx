// @vitest-environment happy-dom
/**
 * The watcher's silence while a lock read is unknown (#6416), asserted through the hook rather than
 * the helpers.
 *
 * The helper tests pin the decision; they cannot see whether the effect still logs. These two cases
 * do: a read that fails after a session was seen running produces no unlock notice and no log
 * entry, and a read that answers still produces one - the second case is what keeps the first from
 * passing on a harness that could never see a notice at all.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const fx = vi.hoisted(() => ({
  /** How the lock read answers: a running session, no session, or a read that fails. */
  mode: 'running' as 'running' | 'idle' | 'failed',
  reads: 0,
  sends: [] as { path: string; title: string }[],
}))

vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (path === '/api/notifications/prefs') return null
    if (path !== '/api/focus/max') return null
    fx.reads += 1
    if (fx.mode === 'failed') throw new Error('the read failed')
    const running = fx.mode === 'running'
    return {
      ok: true,
      lock: {
        active: running,
        mode: 'max',
        sessionId: running ? 7 : null,
        endsAt: running ? null : null,
      },
    }
  },
  apiSend: async (path: string, _method: string, body: { title?: string }) => {
    fx.sends.push({ path, title: body?.title ?? '' })
  },
}))

vi.mock('@/platform/permissions', () => ({
  deliverLocalNotification: async () => {},
}))

import { MaxFocusNotifier } from '../src/lib/use-max-focus-notifier'

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <MaxFocusNotifier />
    </QueryClientProvider>,
  )
  return client
}

const logTitles = () =>
  fx.sends.filter((s) => s.path === '/api/notifications/log').map((s) => s.title)

beforeEach(() => {
  fx.mode = 'running'
  fx.reads = 0
  fx.sends = []
})

afterEach(cleanup)

describe('a lock read that failed', () => {
  it('never reports an unlock for a session last seen running', async () => {
    const client = mount()
    await waitFor(() => expect(logTitles()).toContain('Max Focus engaged'))
    fx.mode = 'failed'
    await client.refetchQueries({ queryKey: ['focus-max-lock'] })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(logTitles()).not.toContain('Max Focus unlocked')
    expect(logTitles()).toEqual(['Max Focus engaged'])
  })

  it('still reports the unlock when a read answers', async () => {
    const client = mount()
    await waitFor(() => expect(logTitles()).toContain('Max Focus engaged'))
    fx.mode = 'idle'
    await client.refetchQueries({ queryKey: ['focus-max-lock'] })
    await waitFor(() => expect(logTitles()).toContain('Max Focus unlocked'))
  })
})
