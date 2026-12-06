/**
 * The room timer has a client (AMB-803, F21): /rooms/[code] renders `room.timer` from the room
 * object against a measured clock offset, the host's start, pause and resume go out as timer
 * frames on the socket, and the screen claims a room membership only while it holds a seat.
 *
 * The socket is a stub: this proves what the client sends and shows. It does not prove that a
 * worker is deployed or that the real room object answers (see the decision note for F20/F22).
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { IDLE_TIMER, type SharedTimer } from '@learning-hub/core/ambient/shared-timer'
import { roomIdForSession } from '@learning-hub/core/focus/start/room-start'
import { liveMembership, seatedMembership } from '@learning-hub/core/focus/resume/room-presence'

const NOW = Date.parse('2026-12-04T12:00:00.000Z')
const SERVER_AHEAD_MS = 5_000

const stub = vi.hoisted(() => {
  const sockets: {
    options: Record<string, (...args: never[]) => void>
    sent: Record<string, unknown>[]
    disconnected: boolean
  }[] = []
  class StubSocket {
    sent: Record<string, unknown>[] = []
    disconnected = false
    options: Record<string, (...args: never[]) => void>
    constructor(options: Record<string, (...args: never[]) => void>) {
      this.options = options
      sockets.push(this)
    }
    connect() {}
    retry() {}
    close() {}
    disconnect() {
      this.disconnected = true
    }
    send(frame: Record<string, unknown>) {
      this.sent.push(frame)
    }
  }
  return { sockets, StubSocket }
})
const sockets = stub.sockets

vi.mock('@/lib/online-socket', async (original) => ({
  ...(await original<typeof import('@/lib/online-socket')>()),
  OnlineSocket: stub.StubSocket,
}))

const clock = vi.hoisted(() => ({ serverNowMs: 0 }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.startsWith('/api/online/identity')) return { identity: { alias: 'Sara' } }
    return {
      ok: true,
      server: 'http://worker.test',
      serverNowMs: clock.serverNowMs,
      room: roomState(IDLE_TIMER),
    }
  }),
}))

import { RoomScreen } from '../src/components/rooms/RoomScreen'

const en = createTranslator('en').t

function roomState(timer: SharedTimer) {
  return {
    code: 'ABC234',
    title: 'Reading circle',
    topic: '',
    timerMode: 'pomodoro',
    pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5,
    isBreak: false,
    timer,
    hostId: 'host-1',
    capacity: 5,
    locked: false,
    queue: [],
    mutedIds: [],
    removedIds: [],
    coHostIds: [],
    participants: [
      {
        id: 'host-1',
        alias: 'Ahmed',
        status: 'studying',
        streak: 0,
        cardsReviewed: 0,
        joinedAt: '',
      },
      {
        id: 'guest-1',
        alias: 'Sara',
        status: 'studying',
        streak: 0,
        cardsReviewed: 0,
        joinedAt: '',
      },
    ],
  }
}

const running: SharedTimer = {
  ...IDLE_TIMER,
  status: 'running',
  // On the server clock: 60 s into a 25 minute block.
  startedAtMs: NOW + SERVER_AHEAD_MS - 60_000,
  durationMs: 25 * 60_000,
  startedBy: 'host-1',
}

async function open(ownId: string, timer: SharedTimer) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RoomScreen code="ABC234" />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(sockets.length).toBeGreaterThan(0))
  const socket = sockets[sockets.length - 1]
  act(() => {
    socket.options.onWelcome({
      participantId: ownId,
      hostId: 'host-1',
      serverNowMs: clock.serverNowMs,
    } as never)
    socket.options.onStatusChange('connected' as never)
    socket.options.onState(roomState(timer) as never)
  })
  return socket
}

beforeEach(() => {
  clock.serverNowMs = NOW + SERVER_AHEAD_MS
  sockets.length = 0
  window.localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the room timer', () => {
  it('shows the time left on the server clock, using the measured offset', async () => {
    await open('guest-1', running)
    // Without the 5 s offset this device would read 24:05.
    expect(await screen.findByRole('timer')).toHaveProperty('textContent', '24:00')
  })

  it('sends the host start, pause and resume as timer frames', async () => {
    const socket = await open('host-1', IDLE_TIMER)
    fireEvent.click(await screen.findByText(en('rooms.timer.action.start')))
    expect(socket.sent).toContainEqual({ type: 'timer_start', isBreak: false })
    fireEvent.click(screen.getByText(en('rooms.timer.action.startBreak')))
    expect(socket.sent).toContainEqual({ type: 'timer_start', isBreak: true })

    act(() => socket.options.onState(roomState(running) as never))
    fireEvent.click(await screen.findByText(en('rooms.timer.action.pause')))
    expect(socket.sent).toContainEqual({ type: 'timer_pause' })

    const paused: SharedTimer = { ...running, status: 'paused', remainingAtPauseMs: 600_000 }
    act(() => socket.options.onState(roomState(paused) as never))
    fireEvent.click(await screen.findByText(en('rooms.timer.action.resume')))
    expect(socket.sent).toContainEqual({ type: 'timer_resume' })
  })

  it('applies nothing locally and says why when the room refuses a frame', async () => {
    const socket = await open('host-1', IDLE_TIMER)
    fireEvent.click(await screen.findByText(en('rooms.timer.action.start')))
    act(() => socket.options.onTimerRefused('not-allowed' as never))
    expect(await screen.findByText(en('rooms.timer.refused.notAllowed'))).toBeTruthy()
    expect(screen.getByRole('timer').textContent).toBe(en('rooms.timer.none'))
  })

  it('keeps the controls off for a guest and says only the host may use them', async () => {
    const socket = await open('guest-1', IDLE_TIMER)
    const start = (await screen.findByText(en('rooms.timer.action.start'))).closest('button')
    expect(start?.hasAttribute('disabled')).toBe(true)
    expect(screen.getByText(en('rooms.timer.hostOnly'))).toBeTruthy()
    expect(socket.sent.filter((f) => String(f.type).startsWith('timer_'))).toEqual([])
  })
})

describe('the room membership this device may claim', () => {
  it('is written while a seat is held, carries the room code, and feeds room_id', async () => {
    await open('guest-1', running)
    const stored = JSON.parse(window.localStorage.getItem('focus.lock.room') ?? 'null')
    expect(stored).toMatchObject({ inRoom: true, roomCode: 'ABC234' })
    expect(roomIdForSession(stored, Date.now())).toBe('ABC234')
  })

  it('is not written for someone who holds no seat', async () => {
    await open('stranger', running)
    expect(window.localStorage.getItem('focus.lock.room')).toBeNull()
  })

  it('reads as no room once nobody has confirmed it for a minute, or with no room code', () => {
    const seen = seatedMembership('ABC234', false, NOW)
    expect(roomIdForSession(seen, NOW + 59_000)).toBe('ABC234')
    expect(roomIdForSession(seen, NOW + 60_000)).toBeUndefined()
    expect(liveMembership({ inRoom: true, host: false, ended: false }, NOW).inRoom).toBe(false)
  })

  it('closes the socket when the focus screen clears the record', async () => {
    const socket = await open('guest-1', running)
    act(() => {
      window.localStorage.removeItem('focus.lock.room')
      window.dispatchEvent(new StorageEvent('storage', { key: 'focus.lock.room', newValue: null }))
    })
    expect(socket.disconnected).toBe(true)
    expect(await screen.findByText(en('focStart.discard.roomLeft'))).toBeTruthy()
  })
})
