import { describe, expect, it } from 'vitest'
import { StudyRoom, upgradeRoom } from '../src/study-room'
import type { StudyRoomState } from '@learning-hub/core/online'
import { IDLE_TIMER } from '@learning-hub/core/ambient/shared-timer'

const T0 = Date.parse('2026-03-02T10:00:00.000Z')
const MIN = 60_000

/** In-memory DurableObjectState with storage alarms and a socket registry. */
function fakeState(initial: Record<string, unknown> = {}) {
  const store = new Map<string, unknown>(Object.entries(initial))
  const alarms: { at: number | null } = { at: null }
  const sockets: WebSocket[] = []
  const state = {
    id: { toString: () => 'do_study' },
    storage: {
      get: async <T>(key: string) => store.get(key) as T | undefined,
      put: async (key: string, value: unknown) => {
        store.set(key, structuredClone(value))
      },
      delete: async (key: string) => store.delete(key),
      setAlarm: async (at: number) => {
        alarms.at = at
      },
      getAlarm: async () => alarms.at,
      deleteAlarm: async () => {
        alarms.at = null
      },
    },
    blockConcurrencyWhile: async <T>(cb: () => Promise<T>) => cb(),
    acceptWebSocket: (ws: WebSocket) => {
      sockets.push(ws)
    },
    getWebSockets: () => sockets,
  } as unknown as DurableObjectState
  return { state, store, alarms, sockets }
}

/** A socket that records the frames the room sends it. */
function fakeSocket() {
  let attachment: unknown = null
  const sent: Record<string, unknown>[] = []
  const ws = {
    serializeAttachment: (a: unknown) => {
      attachment = a
    },
    deserializeAttachment: () => attachment,
    send: (payload: string) => {
      sent.push(JSON.parse(payload) as Record<string, unknown>)
    },
    close: () => undefined,
    sent,
    last: () => sent[sent.length - 1] ?? {},
    framesOfType: (type: string) => sent.filter((f) => f.type === type),
  }
  return ws
}

function makeRoom(clock: { now: number }, initial: Record<string, unknown> = {}) {
  const fs = fakeState(initial)
  const room = new StudyRoom(fs.state, { now: () => clock.now })
  return { room, ...fs }
}

async function initRoom(room: StudyRoom, overrides: Record<string, unknown> = {}) {
  return room.fetch(
    new Request('http://do/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'ABC234',
        title: 'Focus Session',
        pomodoroWorkMinutes: 25,
        pomodoroBreakMinutes: 5,
        ...overrides,
      }),
    }),
  )
}

async function join(
  room: StudyRoom,
  ws: ReturnType<typeof fakeSocket>,
  alias = 'Host',
  registry?: WebSocket[],
) {
  // The room only broadcasts to sockets the platform accepted; register this one first.
  registry?.push(ws as unknown as WebSocket)
  await room.webSocketMessage(
    ws as unknown as WebSocket,
    JSON.stringify({ type: 'join', participant: { alias } }),
  )
  const welcome = ws.framesOfType('welcome')[0]
  return String(welcome?.participantId)
}

async function send(room: StudyRoom, ws: ReturnType<typeof fakeSocket>, frame: unknown) {
  await room.webSocketMessage(ws as unknown as WebSocket, JSON.stringify(frame))
}

async function roomState(room: StudyRoom): Promise<StudyRoomState> {
  const res = await room.fetch(new Request('http://do/info'))
  const data = (await res.json()) as { room: StudyRoomState }
  return data.room
}

describe('StudyRoom shared timer', () => {
  it('makes the first joiner the host and starts a block at the room length', async () => {
    const clock = { now: T0 }
    const { room, alarms } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    const hostId = await join(room, host)
    expect(host.framesOfType('welcome')[0]?.hostId).toBe(hostId)

    await send(room, host, { type: 'timer_start' })
    const state = await roomState(room)
    expect(state.timer).toMatchObject({
      status: 'running',
      startedAtMs: T0,
      durationMs: 25 * MIN,
      startedBy: hostId,
    })
    expect(alarms.at).toBe(T0 + 25 * MIN)
  })

  it('refuses a guest control of a host-permission room and leaves the timer alone', async () => {
    const clock = { now: T0 }
    const { room, alarms } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, host)
    await join(room, guest, 'Guest')

    await send(room, guest, { type: 'timer_start' })
    expect(guest.last()).toMatchObject({ type: 'timer_refused', code: 'not-allowed' })
    expect((await roomState(room)).timer.status).toBe('idle')
    expect(alarms.at).toBeNull()

    // The legacy frame goes through the same rule, so it cannot be used to bypass it either.
    await send(room, guest, { type: 'timer_toggle' })
    expect(guest.last()).toMatchObject({ type: 'timer_refused', code: 'not-allowed' })
    expect((await roomState(room)).timer.status).toBe('idle')
  })

  it('lets anyone control the timer when the room asks for it', async () => {
    const clock = { now: T0 }
    const { room } = makeRoom(clock)
    await initRoom(room, { permission: 'anyone' })
    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, host)
    await join(room, guest, 'Guest')

    await send(room, guest, { type: 'timer_start', isBreak: true })
    const state = await roomState(room)
    expect(state.timer.status).toBe('running')
    expect(state.timer.permission).toBe('anyone')
    // A break block takes the break length, never a client-supplied one.
    expect(state.timer.durationMs).toBe(5 * MIN)
    expect(state.isBreak).toBe(true)
  })

  it('ends the block from the alarm, with nobody connected', async () => {
    const clock = { now: T0 }
    const { room, alarms } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    await join(room, host)
    await send(room, host, { type: 'timer_start' })

    clock.now = T0 + 25 * MIN + 1
    await room.alarm()
    const state = await roomState(room)
    expect(state.timer.status).toBe('ended')
    expect(alarms.at).toBeNull()
  })

  it('settles an expired block on join instead of resuming it', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    await join(room, host)
    await send(room, host, { type: 'timer_start' })

    clock.now = T0 + 30 * MIN
    const late = fakeSocket()
    await join(room, late, 'Late', sockets)
    const stateFrame = late.framesOfType('state').at(-1) as
      { room: StudyRoomState; serverNowMs: number } | undefined
    expect(stateFrame?.room.timer.status).toBe('ended')
    expect(stateFrame?.serverNowMs).toBe(T0 + 30 * MIN)
  })

  it('keeps the paused remainder across pause and resume', async () => {
    const clock = { now: T0 }
    const { room, alarms } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    const hostId = await join(room, host)
    await send(room, host, { type: 'timer_start' })

    clock.now = T0 + 10 * MIN
    await send(room, host, { type: 'timer_pause' })
    let state = await roomState(room)
    expect(state.timer).toMatchObject({ status: 'paused', remainingAtPauseMs: 15 * MIN })
    expect(state.timer.pausedBy).toBe(hostId)
    expect(alarms.at).toBeNull()

    clock.now = T0 + 40 * MIN
    await send(room, host, { type: 'timer_resume' })
    state = await roomState(room)
    expect(state.timer.status).toBe('running')
    // The clock moved 30 minutes while paused, so the block must still have 15 left.
    expect(state.timer.durationMs - (clock.now - (state.timer.startedAtMs ?? 0))).toBe(15 * MIN)
    expect(alarms.at).toBe(clock.now + 15 * MIN)

    await send(room, host, { type: 'timer_resume' })
    expect(host.last()).toMatchObject({ type: 'timer_refused', code: 'not-paused' })
  })

  it('refuses a pause when nothing is running', async () => {
    const clock = { now: T0 }
    const { room } = makeRoom(clock)
    await initRoom(room)
    const host = fakeSocket()
    await join(room, host)

    await send(room, host, { type: 'timer_pause' })
    expect(host.last()).toMatchObject({ type: 'timer_refused', code: 'not-running' })
  })

  it('passes the host role to the longest-present participant on leave', async () => {
    const clock = { now: T0 }
    const { room } = makeRoom(clock)
    await initRoom(room)
    const first = fakeSocket()
    const second = fakeSocket()
    const firstId = await join(room, first)
    clock.now = T0 + MIN
    const secondId = await join(room, second, 'Second')
    expect((await roomState(room)).hostId).toBe(firstId)

    await room.webSocketClose(first as unknown as WebSocket)
    expect((await roomState(room)).hostId).toBe(secondId)

    await room.webSocketClose(second as unknown as WebSocket)
    expect((await roomState(room)).hostId).toBeNull()
  })

  it('refuses room settings whose block length is out of range', async () => {
    const clock = { now: T0 }
    const { room } = makeRoom(clock)
    expect((await initRoom(room)).status).toBe(200)
    const tooShort = await initRoom(room, { pomodoroWorkMinutes: 0 })
    expect(tooShort.status).toBe(400)
    const tooLong = await initRoom(room, { pomodoroWorkMinutes: 241 })
    expect(tooLong.status).toBe(400)
    const noTitle = await initRoom(room, { title: '   ' })
    expect(noTitle.status).toBe(400)
    expect((await roomState(room)).timer.status).toBe('idle')
  })
})

describe('upgradeRoom', () => {
  const legacy = {
    code: 'ABC234',
    title: 'Legacy room',
    timerMode: 'pomodoro',
    pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5,
    isBreak: false,
    participants: [
      {
        id: 'p1',
        alias: 'Someone',
        status: 'studying',
        streak: 0,
        cardsReviewed: 0,
        joinedAt: new Date(T0).toISOString(),
      },
    ],
  } as unknown as StudyRoomState

  it('rebuilds a running block from the legacy expiry instant', () => {
    const upgraded = upgradeRoom(
      { ...legacy, timerExpiresAt: new Date(T0 + 10 * MIN).toISOString() },
      T0,
    )
    expect(upgraded.timer).toMatchObject({
      status: 'running',
      startedAtMs: T0 + 10 * MIN - 25 * MIN,
      durationMs: 25 * MIN,
    })
    // Participants never survive a restart; the host role is unset until someone joins.
    expect(upgraded.participants).toEqual([])
    expect(upgraded.hostId).toBeNull()
  })

  it('settles a legacy block that ran out while the object was evicted', () => {
    const upgraded = upgradeRoom(
      { ...legacy, timerExpiresAt: new Date(T0 - MIN).toISOString() },
      T0,
    )
    expect(upgraded.timer.status).toBe('ended')
  })

  it('leaves a room with no block idle', () => {
    const upgraded = upgradeRoom({ ...legacy, timerExpiresAt: null }, T0)
    expect(upgraded.timer).toEqual(IDLE_TIMER)
  })
})
