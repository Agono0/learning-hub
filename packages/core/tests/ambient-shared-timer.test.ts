import { describe, expect, it } from 'vitest'
import {
  IDLE_TIMER,
  canControlTimer,
  correctDrift,
  displayedLeftMs,
  estimateOffsetMs,
  offsetStale,
  pauseBlock,
  presenceExpired,
  presenceFor,
  presenceHandle,
  presenceUpdateAllowed,
  resumeBlock,
  roomShouldClose,
  settleTimer,
  startBlock,
  summarizePresence,
  timeLeftMs,
  type SharedTimer,
} from '../src'

const MIN = 60_000
const running = (
  t0 = 1_000_000,
  d = 25 * MIN,
  permission: SharedTimer['permission'] = 'host',
): SharedTimer => {
  const r = startBlock({ ...IDLE_TIMER, permission }, 'host', 'host', d, t0)
  if (!r.ok) throw new Error('start failed')
  return r.timer
}

describe('presence', () => {
  it('hides, prefers the league handle, falls back to generated', () => {
    expect(
      presenceHandle({ hidden: true, leagueHandle: 'amal', generated: 'Quiet Fox' }),
    ).toBeNull()
    expect(presenceHandle({ hidden: false, leagueHandle: ' amal ', generated: 'Quiet Fox' })).toBe(
      'amal',
    )
    expect(presenceHandle({ hidden: false, leagueHandle: '  ', generated: 'Quiet Fox' })).toBe(
      'Quiet Fox',
    )
  })
  it('throttles to one update per 10 s unless the state changed', () => {
    expect(presenceUpdateAllowed(0, 9_999, false)).toBe(false)
    expect(presenceUpdateAllowed(0, 10_000, false)).toBe(true)
    expect(presenceUpdateAllowed(0, 1, true)).toBe(true)
    expect(presenceUpdateAllowed(null, 1, false)).toBe(true)
  })
  it('expires a dropped connection at 60 s and counts hidden people', () => {
    expect(presenceExpired(0, 59_999)).toBe(false)
    expect(presenceExpired(0, 60_000)).toBe(true)
    const s = summarizePresence([
      { handle: null, state: 'focus', joinedAt: 'a' },
      { handle: null, state: 'idle', joinedAt: 'b' },
    ])
    expect(s).toMatchObject({ total: 2, hidden: 2 })
    expect(s.named).toHaveLength(0)
  })
})

describe('permissions', () => {
  it('host-only blocks others from starting and pausing, anyone allows all', () => {
    expect(canControlTimer('host', 'x', 'host')).toBe(false)
    expect(canControlTimer('host', 'host', 'host')).toBe(true)
    expect(canControlTimer('host', 'x', null)).toBe(false)
    expect(canControlTimer('anyone', 'x', null)).toBe(true)
    const t = running()
    expect(pauseBlock(t, 'x', 'host', t.startedAtMs! + 1000)).toEqual({
      ok: false,
      reason: 'not-allowed',
    })
    expect(startBlock(IDLE_TIMER, 'x', 'host', 25 * MIN, 0)).toEqual({
      ok: false,
      reason: 'not-allowed',
    })
  })
  it('refuses absurd durations', () => {
    expect(startBlock(IDLE_TIMER, 'h', 'h', 5, 0)).toEqual({ ok: false, reason: 'bad-duration' })
    expect(startBlock(IDLE_TIMER, 'h', 'h', 10 * 60 * MIN, 0)).toEqual({
      ok: false,
      reason: 'bad-duration',
    })
  })
})

describe('block lifecycle', () => {
  it('pause records who paused and keeps the remainder through a resume', () => {
    const t = running()
    const p = pauseBlock(t, 'host', 'host', t.startedAtMs! + 10 * MIN)
    expect(p.ok && p.timer.pausedBy).toBe('host')
    if (!p.ok) throw new Error()
    expect(timeLeftMs(p.timer, t.startedAtMs! + 99 * MIN)).toBe(15 * MIN)
    const resumeAt = t.startedAtMs! + 30 * MIN
    const r = resumeBlock(p.timer, 'host', 'host', resumeAt)
    if (!r.ok) throw new Error()
    expect(timeLeftMs(r.timer, resumeAt)).toBe(15 * MIN)
    expect(timeLeftMs(r.timer, resumeAt + 5 * MIN)).toBe(10 * MIN)
    expect(r.timer.pausedBy).toBeNull()
  })
  it('ends by itself when the time is up, with no host involved', () => {
    const t = running()
    expect(settleTimer(t, t.startedAtMs! + 25 * MIN - 1).status).toBe('running')
    const ended = settleTimer(t, t.startedAtMs! + 25 * MIN)
    expect(ended.status).toBe('ended')
    expect(timeLeftMs(ended, t.startedAtMs! + 99 * MIN)).toBe(0)
  })
  it('cannot pause what is not running or resume what is not paused', () => {
    expect(pauseBlock(IDLE_TIMER, 'h', 'h', 0)).toEqual({ ok: false, reason: 'not-running' })
    expect(resumeBlock(running(), 'host', 'host', 0)).toEqual({ ok: false, reason: 'not-paused' })
  })
})

describe('offset and drift', () => {
  it('uses the shortest round trip', () => {
    const off = estimateOffsetMs([
      { sentMs: 0, serverMs: 5_000, receivedMs: 800 },
      { sentMs: 1000, serverMs: 6_050, receivedMs: 1_100 },
    ])
    // client clock is 5000 behind the server; the 100 ms trip gives 6050 + 50 - 1100
    expect(off).toBe(5_000)
    expect(estimateOffsetMs([])).toBeNull()
    expect(estimateOffsetMs([{ sentMs: 10, serverMs: 0, receivedMs: 5 }])).toBeNull()
  })
  it('renders from the client clock plus the offset', () => {
    const t = running(10_000)
    expect(displayedLeftMs(t, 4_000, 6_000 + MIN)).toBe(25 * MIN - MIN)
  })
  it('jumps only above 2 s', () => {
    expect(correctDrift(100_000, 101_999)).toBe(100_000)
    expect(correctDrift(100_000, 102_001)).toBe(102_001)
    expect(correctDrift(100_000, 97_999)).toBe(97_999)
  })
  it('re-measures every 60 s and on reconnect', () => {
    expect(offsetStale(0, 59_999, false)).toBe(false)
    expect(offsetStale(0, 60_000, false)).toBe(true)
    expect(offsetStale(0, 1, true)).toBe(true)
    expect(offsetStale(null, 1, false)).toBe(true)
  })
})

describe('leaving and closing', () => {
  it('shows a personal state after leaving the shared timer', () => {
    const t = running()
    expect(presenceFor({ followingRoom: true, timer: t, isBreak: false })).toBe('focus')
    expect(presenceFor({ followingRoom: true, timer: t, isBreak: true })).toBe('break')
    expect(presenceFor({ followingRoom: true, timer: IDLE_TIMER, isBreak: false })).toBe('idle')
    expect(presenceFor({ followingRoom: false, timer: t, isBreak: false })).toBe('personal')
  })
  it('closes a room empty for 10 minutes', () => {
    expect(roomShouldClose(null, 1e9)).toBe(false)
    expect(roomShouldClose(0, 10 * MIN - 1)).toBe(false)
    expect(roomShouldClose(0, 10 * MIN)).toBe(true)
  })
})
