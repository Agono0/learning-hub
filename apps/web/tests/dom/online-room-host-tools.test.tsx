/**
 * The host tools are reachable from the page that creates the room (spec SOC-1301 to SOC-1304).
 *
 * A room created on /online used to have no way into its host tools: the panel was mounted only
 * by RoomScreen, which is reached from /study-session. This renders the real /online page, creates
 * a room, has the socket welcome this person as the host, and asserts the panel, its controls and
 * the frames each control sends to the room object.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as en_l9b } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'
import type { HostActionFrame } from '@learning-hub/core/groups/room-host'

const wire = vi.hoisted(() => ({
  frames: [] as unknown[],
  options: null as null | Record<string, (...args: never[]) => void>,
  room: {
    code: 'ABC234',
    title: 'Deep work',
    timerMode: 'pomodoro',
    pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5,
    isBreak: false,
    timer: { status: 'idle', permission: 'host' },
    hostId: 'host-1',
    capacity: 6,
    locked: false,
    queue: [{ id: 'wait-1', alias: 'Waiting One', requestedAt: 1, offeredAt: null }],
    mutedIds: [],
    removedIds: [],
    coHostIds: [],
    participants: [
      { id: 'host-1', alias: 'Host One', verified: true, cardsReviewed: 0 },
      { id: 'guest-1', alias: 'Guest One', verified: false, cardsReviewed: 3 },
    ],
  },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push() {}, replace() {}, back() {} }),
  usePathname: () => '/online',
  useSearchParams: () => new URLSearchParams(''),
}))

vi.mock('@/lib/online-socket', () => {
  class FakeOnlineSocket {
    constructor(options: Record<string, (...args: never[]) => void>) {
      wire.options = options
    }
    connect() {}
    disconnect() {}
    close() {}
    retry() {}
    send(frame: unknown) {
      wire.frames.push(frame)
    }
  }
  return { OnlineSocket: FakeOnlineSocket, joinRefusalKey: (code: string) => `join.${code}` }
})

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({}),
  apiSend: (url: string) => {
    if (url === '/api/online/rooms')
      return Promise.resolve({
        ok: true,
        code: 'ABC234',
        room: wire.room,
        wsUrl: 'ws://room.test/api/v1/rooms/ABC234/ws',
      })
    return Promise.resolve({ ok: true })
  },
  HubApiError: class extends Error {},
}))

let Page: typeof import('../../app/online/page').default

function renderHub() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  )
}

/** The socket welcome names this participant; the room state says they are the host. */
async function openAsHost() {
  fireEvent.click(await screen.findByRole('button', { name: /create room/i }))
  // The create response opens the socket; only then does a frame have somewhere to land.
  await waitFor(() => expect(wire.options).not.toBeNull())
  await act(async () => {
    wire.options?.onWelcome?.({ participantId: 'host-1', serverNowMs: Date.now() } as never)
    wire.options?.onState?.(wire.room as never)
  })
}

beforeEach(async () => {
  wire.frames.length = 0
  wire.options = null
  window.localStorage.clear()
  Page = (await import('../../app/online/page')).default
})

afterEach(cleanup)

describe('/online: a room created here reaches its host tools', () => {
  it('the host sees the panel, its controls and the queue', async () => {
    renderHub()
    await openAsHost()

    expect(await screen.findByText(en_l9b['rooms.host.title'])).toBeTruthy()
    expect(screen.getByTestId('room-capacity').textContent).toBe('6')
    expect(screen.getByText(en_l9b['rooms.host.roster'])).toBeTruthy()
    expect(screen.getByText(en_l9b['rooms.queue.title'])).toBeTruthy()
    expect(screen.getByText('Waiting One')).toBeTruthy()
  })

  it('a host control asks the room object instead of changing anything locally', async () => {
    renderHub()
    await openAsHost()

    fireEvent.click(await screen.findByRole('button', { name: en_l9b['rooms.host.lock'] }))
    expect(wire.frames).toContainEqual({
      type: 'host_action',
      action: 'lock',
      locked: true,
    } satisfies HostActionFrame)

    fireEvent.click(
      screen.getByRole('button', { name: `${en_l9b['rooms.queue.admit']}: Waiting One` }),
    )
    expect(wire.frames).toContainEqual({
      type: 'host_action',
      action: 'admit',
      target: 'wait-1',
    } satisfies HostActionFrame)
  })

  it('someone who is not the host sees no host tools', async () => {
    renderHub()
    fireEvent.click(await screen.findByRole('button', { name: /create room/i }))
    await waitFor(() => expect(wire.options).not.toBeNull())
    await act(async () => {
      wire.options?.onWelcome?.({ participantId: 'guest-1', serverNowMs: Date.now() } as never)
      wire.options?.onState?.(wire.room as never)
    })
    expect(screen.queryByText(en_l9b['rooms.host.title'])).toBeNull()
  })
})
