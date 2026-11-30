import { describe, expect, it } from 'vitest'
import {
  ADMISSION_MS,
  HOST_AWAY_MS,
  MAX_CO_HOSTS,
  POMODORO_BREAK_MS,
  POMODORO_WORK_MS,
  SEAT_OFFER_MS,
  addCoHost,
  admitOne,
  decideRoomJoin,
  extendTimer,
  handOverIfAway,
  mayDo,
  moderateParticipant,
  nextPhase,
  offerSeat,
  pauseTimer,
  resumeTimer,
  setCapacity,
  setLocked,
  timerRemaining,
  useAdmission,
  type RoomParticipant,
  type RoomSnapshot,
  type TimerState,
} from '../src/groups/room-host'

const p = (
  userId: string,
  role: RoomParticipant['role'],
  joinedAt = 0,
  lastSeenAt = 0,
): RoomParticipant => ({
  userId,
  alias: userId,
  role,
  muted: false,
  joinedAt,
  lastSeenAt,
})
const room = (over: Partial<RoomSnapshot> = {}): RoomSnapshot => ({
  capacity: 3,
  locked: false,
  participants: [p('h', 'host'), p('a', 'participant'), p('b', 'participant')],
  queue: [],
  removed: [],
  admissions: [],
  ...over,
})

describe('capacity and the queue', () => {
  it('joins with room, queues at capacity with a position, and keeps a position on reconnect', () => {
    expect(decideRoomJoin(room({ capacity: 4 }), 'n', 0)).toEqual({ result: 'joined' })
    expect(decideRoomJoin(room(), 'n', 0)).toEqual({ result: 'queued', position: 0, capacity: 3 })
    const q = room({
      queue: [
        { userId: 'x', offeredAt: null },
        { userId: 'n', offeredAt: null },
      ],
    })
    expect(decideRoomJoin(q, 'n', 0)).toEqual({ result: 'queued', position: 1, capacity: 3 })
  })
  it('offers a freed seat to the first waiter and lets it lapse after the window', () => {
    const r = room({
      participants: [p('h', 'host'), p('a', 'participant')],
      queue: [
        { userId: 'x', offeredAt: null },
        { userId: 'y', offeredAt: null },
      ],
    })
    const first = offerSeat(r, 100)
    expect(first.offeredTo).toBe('x')
    expect(offerSeat(first.room, 200).offeredTo).toBeNull()
    const later = offerSeat(first.room, 100 + SEAT_OFFER_MS)
    expect(later.offeredTo).toBe('y')
    expect(later.room.queue.map((q) => q.userId)).toEqual(['y'])
  })
  it('lets only the host raise capacity', () => {
    expect(setCapacity(room(), 'a', 9)).toEqual({ ok: false, error: { code: 'not_allowed' } })
    const ok = setCapacity(room(), 'h', 9)
    expect(ok.ok && ok.room.capacity).toBe(9)
    expect(setCapacity(room(), 'h', 0).ok).toBe(false)
  })
})

describe('host and co-host', () => {
  it('limits co-hosts to two and keeps host only controls with the host', () => {
    const big = room({
      participants: [
        p('h', 'host'),
        p('a', 'participant'),
        p('b', 'participant'),
        p('c', 'participant'),
      ],
    })
    const one = addCoHost(big, 'h', 'a')
    const two = one.ok ? addCoHost(one.room, 'h', 'b') : one
    const three = two.ok ? addCoHost(two.room, 'h', 'c') : two
    expect(three).toEqual({ ok: false, error: { code: 'co_host_limit', max: MAX_CO_HOSTS } })
    expect(mayDo('co_host', 'lock')).toBe(true)
    expect(mayDo('co_host', 'end')).toBe(false)
    expect(mayDo('participant', 'mute')).toBe(false)
  })
  it('refuses a participant granting themselves host', () => {
    expect(addCoHost(room(), 'a', 'a')).toEqual({ ok: false, error: { code: 'not_allowed' } })
  })
  it('hands the room to the earliest co-host after the away window', () => {
    const r = room({
      participants: [p('h', 'host', 0, 0), p('c2', 'co_host', 5, 0), p('c1', 'co_host', 2, 0)],
    })
    expect(handOverIfAway(r, HOST_AWAY_MS)).toBe(r)
    const after = handOverIfAway(r, HOST_AWAY_MS + 1)
    expect(after.participants.find((x) => x.userId === 'c1')?.role).toBe('host')
    expect(after.participants.find((x) => x.userId === 'h')?.role).toBe('participant')
  })
})

describe('mute, remove, lock and admit', () => {
  it('mutes for the session and removes with a barred rejoin', () => {
    const m = moderateParticipant(room(), 'h', 'a', 'mute')
    expect(m.ok && m.room.participants.find((x) => x.userId === 'a')?.muted).toBe(true)
    const rm = moderateParticipant(room(), 'h', 'a', 'remove')
    expect(rm.ok && decideRoomJoin(rm.room, 'a', 0)).toEqual({
      result: 'refused',
      reason: 'removed_by_host',
    })
    expect(moderateParticipant(room(), 'a', 'b', 'mute').ok).toBe(false)
    expect(moderateParticipant(room(), 'h', 'h', 'remove')).toEqual({
      ok: false,
      error: { code: 'cannot_target_host' },
    })
  })
  it('says locked, admits one named person once, and expires the admission', () => {
    const locked = setLocked(room({ capacity: 9 }), 'h', true)
    if (!locked.ok) throw new Error('x')
    expect(decideRoomJoin(locked.room, 'n', 0)).toEqual({ result: 'refused', reason: 'locked' })
    const adm = admitOne(locked.room, 'h', 'n', 1000)
    if (!adm.ok) throw new Error('x')
    expect(decideRoomJoin(adm.room, 'n', 1000 + ADMISSION_MS - 1)).toEqual({ result: 'joined' })
    expect(decideRoomJoin(adm.room, 'n', 1000 + ADMISSION_MS)).toEqual({
      result: 'refused',
      reason: 'locked',
    })
    const used = useAdmission(adm.room.admissions, 'n', 2000)
    expect(used.ok).toBe(true)
    expect(useAdmission(used.admissions, 'n', 3000).ok).toBe(false)
    expect(setLocked(room(), 'a', true).ok).toBe(false)
  })
})

describe('timer', () => {
  const t: TimerState = {
    mode: 'pomodoro',
    phase: 'work',
    phaseStartedAt: 0,
    phaseMs: POMODORO_WORK_MS,
    paused: false,
    pausedRemainingMs: null,
  }
  it('shows remaining time from the server timestamp for a late join', () => {
    expect(timerRemaining(t, 10 * 60_000)).toBe(15 * 60_000)
    expect(timerRemaining(t, 99 * 60_000)).toBe(0)
  })
  it('pauses, resumes without losing time, and extends the running phase', () => {
    const paused = pauseTimer(t, 5 * 60_000)
    expect(timerRemaining(paused, 99 * 60_000)).toBe(20 * 60_000)
    const resumed = resumeTimer(paused, 50 * 60_000)
    expect(timerRemaining(resumed, 50 * 60_000)).toBe(20 * 60_000)
    const ext = extendTimer(t, 60_000)
    expect(timerRemaining(ext, 0)).toBe(POMODORO_WORK_MS + 60_000)
    expect(extendTimer(t, -5)).toBe(t)
  })
  it('moves work to break to work, and freeform stays put', () => {
    const b = nextPhase(t, 100)
    expect(b).toMatchObject({ phase: 'break', phaseMs: POMODORO_BREAK_MS, phaseStartedAt: 100 })
    expect(nextPhase(b, 200).phase).toBe('work')
    const free = { ...t, mode: 'freeform' as const }
    expect(nextPhase(free, 50)).toBe(free)
  })
})
