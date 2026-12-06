/**
 * A failed list read must not leave "Loading ..." on screen.
 *
 * ShareChannelsPanel ("Shared with me") and InviteManager both started their list as `null`
 * and printed a loading line while it was `null`. Their catch set a banner and never set the
 * list, so a refused read left the loading line up for good with no retry. Each test refuses the
 * first read, checks the reader sees the failure and the retry and no loading line, then lets the
 * second read through and checks the list renders.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const server = vi.hoisted(() => ({
  failNext: { subscriptions: 0, 'invite-list': 0 } as Record<string, number>,
  calls: [] as string[],
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiSend: vi.fn(async (_path: string, _method: string, body: { action: string }) => {
      server.calls.push(body.action)
      if ((server.failNext[body.action] ?? 0) > 0) {
        server.failNext[body.action] -= 1
        throw new Error('the hub is unreachable')
      }
      if (body.action === 'subscriptions')
        return {
          ok: true,
          subscriptions: [
            {
              channelId: 'ch-1',
              localVersion: 1,
              subscribedAt: '2026-12-01T00:00:00Z',
              lastSyncAt: null,
              title: 'Organic chemistry',
              authorHandle: 'sara',
              contentType: 'deck',
              visibility: 'link',
              seenVersion: 1,
              hostBaseUrl: null,
              hasPending: false,
            },
          ],
        }
      if (body.action === 'invite-list')
        return {
          ok: true,
          invites: [
            {
              channelId: 'ch-1',
              tokenHash: 'abcdef0123456789',
              label: 'study group',
              createdAt: '2026-12-01T10:00:00Z',
              revokedAt: null,
            },
          ],
        }
      return { ok: true }
    }),
  }
})

import { ShareChannelsPanel } from '@/components/ShareChannelsPanel'
import { InviteManager } from '@/components/share/InviteManager'

describe('share list reads that fail', () => {
  afterEach(() => {
    cleanup()
    server.failNext.subscriptions = 0
    server.failNext['invite-list'] = 0
    server.calls.length = 0
    window.localStorage.clear()
  })

  it('Shared with me: shows the failure and a retry, not "Loading", then the rows', async () => {
    server.failNext.subscriptions = 1
    render(<ShareChannelsPanel />)

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(screen.queryByText('Loading your channels…')).toBeNull()
    expect(screen.queryByText('Organic chemistry')).toBeNull()

    fireEvent.click(retry)

    await waitFor(() => screen.getByText('Organic chemistry'))
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(server.calls.filter((a) => a === 'subscriptions')).toHaveLength(2)
  })

  it('Invites: shows the failure and a retry, not "Loading", then the invites', async () => {
    server.failNext['invite-list'] = 1
    render(<InviteManager channelId="ch-1" />)

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(screen.queryByText('Loading invites…')).toBeNull()

    fireEvent.click(retry)

    await waitFor(() => screen.getByText('study group'))
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(server.calls.filter((a) => a === 'invite-list')).toHaveLength(2)
  })
})
