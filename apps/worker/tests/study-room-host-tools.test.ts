/**
 * The room enforces its own rules (spec SOC-1301 to SOC-1304, SOC-1306).
 *
 * `packages/core/src/groups/room-host.ts` owns capacity, the waiting queue, host and co-host
 * roles, mute, remove, lock and admit, and the host-away handover. Until this change nothing but
 * its own unit test imported it, so a real room had none of that. These tests drive the durable
 * object itself: a join past capacity waits with a position instead of being dropped, a freed
 * seat is offered to the first waiter and lapses if they do not take it, a locked room refuses
 * unless the host admitted the person, a muted participant's messages stop while they keep their
 * seat, a removed participant's socket is closed, and only the host may change the room.
 */
import { describe, expect, it, vi } from 'vitest'
import { StudyRoom } from '../src/study-room'
import type { StudyRoomState } from '@learning-hub/core/online'
import {
  HOST_AWAY_MS,
  SEAT_OFFER_MS,
  type HostAction,
  type HostActionFrame,
} from '@learning-hub/core/groups/room-host'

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

/** A socket that records the frames it is sent and how it was closed. */
function fakeSocket() {
  let attachment: unknown = null
  const sent: Record<string, unknown>[] = []
  const closed: { code?: number; reason?: string }[] = []
  const ws = {
    serializeAttachment: (a: unknown) => {
      attachment = a
    },
    deserializeAttachment: () => attachment,
    send: (payload: string) => {
      sent.push(JSON.parse(payload) as Record<string, unknown>)
    },
    close: (code?: number, reason?: string) => {
      closed.push({ code, reason })
    },
    sent,
    closed,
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

/** Joins a socket, registering it the way the platform does before the room can broadcast. */
async function join(
  room: StudyRoom,
  registry: WebSocket[],
  ws: ReturnType<typeof fakeSocket>,
  alias = 'Host',
) {
  registry.push(ws as unknown as WebSocket)
  await room.webSocketMessage(
    ws as unknown as WebSocket,
    JSON.stringify({ type: 'join', participant: { alias } }),
  )
  const welcome = ws.framesOfType('welcome')[0]
  return String(welcome?.participantId ?? '')
}

/** The frame a host tool puts on the socket, typed by the union the room object parses. */
function hostFrame(action: HostAction): HostActionFrame {
  return { type: 'host_action', ...action }
}

async function send(room: StudyRoom, ws: ReturnType<typeof fakeSocket>, frame: unknown) {
  await room.webSocketMessage(ws as unknown as WebSocket, JSON.stringify(frame))
}

async function roomState(room: StudyRoom): Promise<StudyRoomState> {
  const res = await room.fetch(new Request('http://do/info'))
  const data = (await res.json()) as { room: StudyRoomState }
  return data.room
}

describe('room capacity and the waiting queue', () => {
  it('queues a join past capacity with a position instead of dropping the socket', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const guest = fakeSocket()
    const third = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, guest, 'Guest')
    await join(room, sockets, third, 'Third')

    // The third person holds no seat and is told where they stand.
    expect(third.framesOfType('queued')[0]).toMatchObject({
      type: 'queued',
      position: 0,
      capacity: 2,
      waiting: 1,
    })
    const state = await roomState(room)
    expect(state.participants).toHaveLength(2)
    expect(state.queue).toHaveLength(1)
    expect(state.capacity).toBe(2)
  })

  it('offers a freed seat to the first waiting person, and seats them when they accept', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const guest = fakeSocket()
    const third = fakeSocket()
    const hostId = await join(room, sockets, host)
    await join(room, sockets, guest, 'Guest')
    await join(room, sockets, third, 'Third')

    // The host leaves, which frees one seat.
    await room.webSocketClose(host as unknown as WebSocket)
    expect(third.framesOfType('seat_offered')[0]).toMatchObject({
      type: 'seat_offered',
      expiresInMs: SEAT_OFFER_MS,
    })
    expect((await roomState(room)).queue[0]?.offeredAt).toBe(T0)

    await send(room, third, { type: 'queue_accept', participant: { alias: 'Third' } })
    const after = await roomState(room)
    expect(after.participants.map((p) => p.alias)).toContain('Third')
    expect(after.queue).toHaveLength(0)
    expect(after.participants.find((p) => p.id === hostId)).toBeUndefined()
  })

  it('lapses an offer nobody takes and gives the seat to the next person waiting', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const seated = fakeSocket()
    const first = fakeSocket()
    const second = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, seated, 'Seated')
    await join(room, sockets, first, 'First')
    await join(room, sockets, second, 'Second')

    // Both later guests are waiting; the host leaving frees one seat for the first of them.
    expect((await roomState(room)).queue).toHaveLength(2)
    await room.webSocketClose(host as unknown as WebSocket)
    expect(first.framesOfType('seat_offered')).toHaveLength(1)
    expect(second.framesOfType('seat_offered')).toHaveLength(0)

    // The first waiter does nothing. The alarm runs at the end of the offer window.
    clock.now = T0 + SEAT_OFFER_MS + 1
    await room.alarm()
    expect(second.framesOfType('seat_offered')).toHaveLength(1)

    // A lapsed offer releases the place with the seat: the person who let it go is no longer
    // waiting, so their late accept is refused instead of quietly seating them.
    await send(room, first, { type: 'queue_accept', participant: { alias: 'First' } })
    expect(first.last()).toMatchObject({ type: 'queue_refused', code: 'not_waiting' })
  })

  it('lets a waiting person leave the queue in one action', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const seated = fakeSocket()
    const waiter = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, seated, 'Seated')
    await join(room, sockets, waiter, 'Waiter')
    expect((await roomState(room)).queue).toHaveLength(1)

    await send(room, waiter, { type: 'queue_leave' })
    expect(waiter.framesOfType('queue_left')).toHaveLength(1)
    expect((await roomState(room)).queue).toHaveLength(0)
  })
})

describe('locking a room', () => {
  it('refuses a join to a locked room with the lock reason, and lets one in after unlock', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    await join(room, sockets, host)

    await send(room, host, hostFrame({ action: 'lock', locked: true }))
    expect((await roomState(room)).locked).toBe(true)

    // A locked room refuses a join with the lock reason, not with "full".
    const blocked = fakeSocket()
    await join(room, sockets, blocked, 'Blocked')
    expect(blocked.framesOfType('error')[0]).toMatchObject({ code: 'room_locked' })
    expect(blocked.closed[0]?.reason).toBe('room_locked')
    expect((await roomState(room)).participants).toHaveLength(1)

    // Unlocking admits the next join again. A single named admission is a core rule: the room
    // grants it by participant id, which a socket cannot choose, so it is tested there.
    await send(room, host, hostFrame({ action: 'lock', locked: false }))
    const later = fakeSocket()
    await join(room, sockets, later, 'Later')
    expect(later.framesOfType('welcome')).toHaveLength(1)
    expect((await roomState(room)).participants).toHaveLength(2)
  })
})

describe('host tools', () => {
  it('mutes a participant, refuses their messages, and unmutes them again', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    const guestId = await join(room, sockets, guest, 'Guest')

    await send(room, host, hostFrame({ action: 'mute', target: guestId }))
    expect((await roomState(room)).mutedIds).toEqual([guestId])

    await send(room, guest, { type: 'chat', content: 'am I heard?' })
    expect(guest.framesOfType('chat_refused')[0]).toMatchObject({ code: 'muted' })
    // Nothing reached the room: the host heard no chat frame.
    expect(host.framesOfType('chat')).toHaveLength(0)
    // A mute keeps the seat: the person is still in the roster.
    expect((await roomState(room)).participants).toHaveLength(2)

    await send(room, host, hostFrame({ action: 'unmute', target: guestId }))
    await send(room, guest, { type: 'chat', content: 'hello again' })
    expect(host.framesOfType('chat')).toHaveLength(1)
  })

  it('removes a participant: their socket is closed and the id is remembered', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    const guestId = await join(room, sockets, guest, 'Guest')

    await send(room, host, hostFrame({ action: 'remove', target: guestId }))
    expect(guest.closed[0]?.reason).toBe('removed_by_host')
    const state = await roomState(room)
    expect(state.participants.map((p) => p.id)).not.toContain(guestId)
    expect(state.removedIds).toContain(guestId)
  })

  it('refuses a room change from a participant who is not the host', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, guest, 'Guest')

    await send(room, guest, hostFrame({ action: 'capacity', value: 9 }))
    expect(guest.last()).toMatchObject({ type: 'host_refused', code: 'not_allowed' })
    expect((await roomState(room)).capacity).toBe(5)
  })

  it('refuses a capacity the room cannot seat, with the range in the refusal', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    await join(room, sockets, host)

    // 99 is refused before the rules run: the frame is validated against the same range.
    await send(room, host, hostFrame({ action: 'capacity', value: 99 }))
    expect(host.last()).toMatchObject({ type: 'host_refused', code: 'invalid_action' })

    await send(room, host, hostFrame({ action: 'capacity', value: 8 }))
    expect((await roomState(room)).capacity).toBe(8)
  })

  it('hands the room to the earliest co-host when the host stays away', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    const guestId = await join(room, sockets, guest, 'Guest')

    await send(room, host, hostFrame({ action: 'co_host', target: guestId }))
    expect((await roomState(room)).coHostIds).toEqual([guestId])

    // The host says nothing for longer than the away window; the co-host's heartbeat moves it.
    clock.now = T0 + HOST_AWAY_MS + MIN
    await send(room, guest, { type: 'ping' })
    expect((await roomState(room)).hostId).toBe(guestId)
  })
})
describe('letting a waiting person in', () => {
  it('offers the seat to the waiter the host picked, not just the next in line', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, guest, 'Guest')

    const first = fakeSocket()
    const second = fakeSocket()
    await join(room, sockets, first, 'First')
    await join(room, sockets, second, 'Second')
    expect(second.framesOfType('queued')).toHaveLength(1)
    // A waiting join is never welcomed, so its id is the one the queue holds, not a welcome frame.
    const queuedState = await roomState(room)
    const firstId = queuedState.queue[0]?.id ?? ''
    const secondId = queuedState.queue[1]?.id ?? ''
    expect(secondId).not.toBe('')

    // Two more seats: the first waiter is offered one automatically, the second is still waiting
    // even though a seat is now free. The host picks the second one.
    await send(room, host, hostFrame({ action: 'capacity', value: 4 }))
    expect(first.framesOfType('seat_offered')).toHaveLength(1)
    expect(second.framesOfType('seat_offered')).toHaveLength(0)

    await send(room, host, hostFrame({ action: 'admit', target: secondId }))
    expect(second.framesOfType('seat_offered')).toHaveLength(1)
    expect(host.framesOfType('host_refused')).toHaveLength(0)

    // The offer is a real seat: taking it puts them in the room.
    await send(room, second, { type: 'queue_accept', participant: { alias: 'Second' } })
    expect(second.framesOfType('welcome')).toHaveLength(1)
    const state = await roomState(room)
    expect(state.participants.map((p) => p.id)).toContain(secondId)
    expect(state.queue.map((q) => q.id)).not.toContain(secondId)
    expect(firstId).not.toBe(secondId)
  })

  it('refuses the admit with the reason when every seat is taken', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 2 })

    const host = fakeSocket()
    const guest = fakeSocket()
    await join(room, sockets, host)
    await join(room, sockets, guest, 'Guest')
    const waiting = fakeSocket()
    await join(room, sockets, waiting, 'Waiting')
    const waitingId = (await roomState(room)).queue[0]?.id ?? ''
    expect(waitingId).not.toBe('')

    await send(room, host, hostFrame({ action: 'admit', target: waitingId }))
    // A button that cannot do anything says why, rather than looking like it worked.
    expect(host.framesOfType('host_refused')[0]).toMatchObject({ code: 'room_full' })
    expect(waiting.framesOfType('seat_offered')).toHaveLength(0)
    expect((await roomState(room)).participants).toHaveLength(2)

    // Only the host and co-hosts may let anyone in.
    await send(room, guest, hostFrame({ action: 'admit', target: waitingId }))
    expect(guest.framesOfType('host_refused').at(-1)).toMatchObject({ code: 'not_allowed' })
  })
})
describe('a handler that throws', () => {
  it('tells the socket the frame failed instead of swallowing it, and keeps the room working', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    await join(room, sockets, host)

    // The loop used to catch every throw and say nothing, so a bug in any handler looked to the
    // person pressing the button exactly like a button that does nothing.
    const boom = vi
      .spyOn(room as unknown as { applyHostAction: () => Promise<void> }, 'applyHostAction')
      .mockRejectedValueOnce(new Error('boom'))
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})

    await send(room, host, hostFrame({ action: 'lock', locked: true }))
    expect(host.framesOfType('frame_refused')[0]).toMatchObject({
      code: 'internal_error',
      frame: 'host_action',
    })
    expect(errors).toHaveBeenCalled()
    expect(JSON.stringify(errors.mock.calls[0])).toContain('host_action')

    boom.mockRestore()
    errors.mockRestore()

    // The room is still serving frames on the same socket.
    await send(room, host, { type: 'ping' })
    expect(host.framesOfType('pong')).toHaveLength(1)
  })

  it('refuses a frame it cannot parse, by name, instead of dropping it', async () => {
    const clock = { now: T0 }
    const { room, sockets } = makeRoom(clock)
    await initRoom(room, { capacity: 5 })

    const host = fakeSocket()
    await join(room, sockets, host)

    await room.webSocketMessage(host as unknown as WebSocket, 'not json at all')
    expect(host.framesOfType('frame_refused')[0]).toMatchObject({ code: 'invalid_json' })

    await room.webSocketMessage(host as unknown as WebSocket, '[1,2,3]')
    expect(host.framesOfType('frame_refused')[1]).toMatchObject({ code: 'invalid_frame' })
  })
})
