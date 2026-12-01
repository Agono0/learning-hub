import { describe, expect, it } from 'vitest'
import { StudyRoom } from '../src/study-room'

/**
 * A room code that was never created must not produce a room. The platform hands out an object
 * for any name it derives, so an uninitialized object used to answer /info with a fabricated
 * empty room (and accept a socket into it), which made a mistyped or stale code look real. The
 * object now tracks whether /init or stored state ever created the room and answers 404
 * `room_not_found` otherwise.
 */

const T0 = Date.parse('2026-03-02T10:00:00.000Z')

function fakeState(initial: Record<string, unknown> = {}) {
  const store = new Map<string, unknown>(Object.entries(initial))
  const sockets: WebSocket[] = []
  const state = {
    id: { toString: () => 'do_study' },
    storage: {
      get: async <T>(key: string) => store.get(key) as T | undefined,
      put: async (key: string, value: unknown) => {
        store.set(key, structuredClone(value))
      },
      delete: async (key: string) => store.delete(key),
      setAlarm: async () => undefined,
      getAlarm: async () => null,
      deleteAlarm: async () => undefined,
    },
    blockConcurrencyWhile: async <T>(cb: () => Promise<T>) => cb(),
    acceptWebSocket: (ws: WebSocket) => {
      sockets.push(ws)
    },
    getWebSockets: () => sockets,
  } as unknown as DurableObjectState
  return { state, store, sockets }
}

function makeRoom(initial: Record<string, unknown> = {}) {
  const fs = fakeState(initial)
  const room = new StudyRoom(fs.state, { now: () => T0 })
  return { room, ...fs }
}

describe('study room not found', () => {
  it('GET /info on a code that was never created is a 404 room_not_found', async () => {
    const { room } = makeRoom()
    const res = await room.fetch(new Request('http://do/info'))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ ok: false, error: 'room_not_found' })
  })

  it('a socket upgrade on a code that was never created is refused with the same 404', async () => {
    const { room, sockets } = makeRoom()
    const res = await room.fetch(new Request('http://do/ws', { headers: { Upgrade: 'websocket' } }))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ ok: false, error: 'room_not_found' })
    expect(sockets).toHaveLength(0)
  })

  it('after /init the same code answers /info with the real room', async () => {
    const { room } = makeRoom()
    const init = await room.fetch(
      new Request('http://do/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: 'ABC123',
          title: 'Algorithms',
          pomodoroWorkMinutes: 25,
          pomodoroBreakMinutes: 5,
        }),
      }),
    )
    expect(init.status).toBe(200)
    const info = await room.fetch(new Request('http://do/info'))
    expect(info.status).toBe(200)
    const body = (await info.json()) as { ok: boolean; room: { code: string; title: string } }
    expect(body.ok).toBe(true)
    expect(body.room.code).toBe('ABC123')
    expect(body.room.title).toBe('Algorithms')
  })

  it('a stored room restored on boot counts as created', async () => {
    const { room } = makeRoom({
      room: {
        code: 'REST1D',
        title: 'Restored room',
        timerMode: 'pomodoro',
        pomodoroWorkMinutes: 25,
        pomodoroBreakMinutes: 5,
        isBreak: false,
        hostId: null,
        participants: [],
      },
    })
    const info = await room.fetch(new Request('http://do/info'))
    expect(info.status).toBe(200)
    const body = (await info.json()) as { ok: boolean; room: { code: string } }
    expect(body.room.code).toBe('REST1D')
  })
})
