import { describe, expect, it } from 'vitest'
import {
  ADMISSION_MS,
  HOST_AWAY_MS,
  MAX_CO_HOSTS,
  MAX_ROOM_CAPACITY,
  MIN_ROOM_CAPACITY,
  POMODORO_BREAK_MS,
  POMODORO_WORK_MS,
  SEAT_OFFER_MS,
  addCoHost,
  admitOne,
  admitWaiting,
  decideRoomJoin,
  extendTimer,
  handOverIfAway,
  mayDo,
  moderateParticipant,
  nextPhase,
  offerSeat,
  leaveQueue,
  pauseTimer,
  queuePosition,
  removeCoHost,
  resumeTimer,
  setCapacity,
  setLocked,
  timerRemaining,
  unmuteParticipant,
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

describe('host tools the room enforces on itself', () => {
  it('refuses a capacity outside the range the room can seat, with the range', () => {
    expect(setCapacity(room(), 'h', MIN_ROOM_CAPACITY - 1)).toEqual({
      ok: false,
      error: { code: 'capacity_out_of_range', min: MIN_ROOM_CAPACITY, max: MAX_ROOM_CAPACITY },
    })
    expect(setCapacity(room(), 'h', MAX_ROOM_CAPACITY + 1)).toEqual({
      ok: false,
      error: { code: 'capacity_out_of_range', min: MIN_ROOM_CAPACITY, max: MAX_ROOM_CAPACITY },
    })
    const atFloor = setCapacity(room(), 'h', MIN_ROOM_CAPACITY)
    expect(atFloor.ok && atFloor.room.capacity).toBe(MIN_ROOM_CAPACITY)
    const atCeiling = setCapacity(room(), 'h', MAX_ROOM_CAPACITY)
    expect(atCeiling.ok && atCeiling.room.capacity).toBe(MAX_ROOM_CAPACITY)
  })

  it('unmutes a muted participant and says when there was nothing to lift', () => {
    const muted = moderateParticipant(room(), 'h', 'a', 'mute')
    expect(muted.ok).toBe(true)
    if (!muted.ok) return
    expect(muted.room.participants.find((x) => x.userId === 'a')?.muted).toBe(true)

    const lifted = unmuteParticipant(muted.room, 'h', 'a')
    expect(lifted.ok && lifted.room.participants.find((x) => x.userId === 'a')?.muted).toBe(false)

    // A second unmute changes nothing and says so instead of pretending it worked.
    if (lifted.ok) {
      expect(unmuteParticipant(lifted.room, 'h', 'a')).toEqual({
        ok: false,
        error: { code: 'no_change' },
      })
    }
    // A participant cannot unmute themselves back into the room.
    expect(unmuteParticipant(muted.room, 'a', 'a')).toEqual({
      ok: false,
      error: { code: 'not_allowed' },
    })
  })

  it('takes a co-host back off the host list without touching the host', () => {
    const made = addCoHost(room(), 'h', 'a')
    expect(made.ok).toBe(true)
    if (!made.ok) return
    const dropped = removeCoHost(made.room, 'h', 'a')
    expect(dropped.ok && dropped.room.participants.find((x) => x.userId === 'a')?.role).toBe(
      'participant',
    )
    expect(dropped.ok && dropped.room.participants.find((x) => x.userId === 'h')?.role).toBe('host')
    if (dropped.ok) {
      expect(removeCoHost(dropped.room, 'h', 'a')).toEqual({
        ok: false,
        error: { code: 'no_change' },
      })
    }
  })

  it('lets a waiting person leave the queue, and reports where they stand while they wait', () => {
    const waiting = room({
      queue: [
        { userId: 'x', offeredAt: null },
        { userId: 'y', offeredAt: null },
      ],
    })
    expect(queuePosition(waiting, 'y')).toBe(1)
    expect(queuePosition(waiting, 'nobody')).toBe(-1)

    const left = leaveQueue(waiting, 'x')
    expect(left.queue.map((q) => q.userId)).toEqual(['y'])
    // Leaving twice is a no-op rather than a second change.
    expect(leaveQueue(left, 'x')).toBe(left)
  })
})

describe('admitting one person', () => {
  it('offers a free seat to the waiting person the host picked, out of queue order', () => {
    const waiting = room({
      capacity: 5,
      queue: [
        { userId: 'x', offeredAt: null },
        { userId: 'y', offeredAt: null },
      ],
    })
    const admitted = admitWaiting(waiting, 'h', 'y', 1_000)
    expect(admitted.ok).toBe(true)
    if (!admitted.ok) return
    expect(admitted.offered).toBe(true)
    expect(admitted.room.queue.find((q) => q.userId === 'y')?.offeredAt).toBe(1_000)
    expect(admitted.room.queue.find((q) => q.userId === 'x')?.offeredAt).toBeNull()
    const again = admitWaiting(admitted.room, 'h', 'y', 2_000)
    expect(again.ok && again.offered).toBe(false)
  })

  it('grants a single-use admission to someone who is not waiting', () => {
    const locked = setLocked(room(), 'h', true)
    expect(locked.ok).toBe(true)
    if (!locked.ok) return
    const admitted = admitWaiting(locked.room, 'h', 'late', 5_000)
    expect(admitted.ok && admitted.offered).toBe(false)
    if (!admitted.ok) return
    expect(admitted.room.admissions).toEqual([{ userId: 'late', grantedAt: 5_000, used: false }])
    expect(decideRoomJoin(admitted.room, 'late', 5_001).result).toBe('joined')
    expect(useAdmission(admitted.room.admissions, 'late', 5_001).ok).toBe(true)
    expect(useAdmission(admitted.room.admissions, 'late', 5_000 + ADMISSION_MS).ok).toBe(false)
  })

  it('refuses with the reason when there is no seat to give or the person was removed', () => {
    const full = room({
      capacity: 1,
      queue: [{ userId: 'x', offeredAt: null }],
    })
    expect(admitWaiting(full, 'h', 'x', 1_000)).toEqual({
      ok: false,
      error: { code: 'room_full' },
    })
    const removed = room({ removed: ['banned'] })
    expect(admitWaiting(removed, 'h', 'banned', 1_000)).toEqual({
      ok: false,
      error: { code: 'removed_by_host' },
    })
    expect(admitWaiting(full, 'a', 'x', 1_000)).toEqual({
      ok: false,
      error: { code: 'not_allowed' },
    })
  })
})
