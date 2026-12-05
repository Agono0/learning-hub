import { describe, expect, it } from 'vitest'
import {
  addDays,
  createPause,
  isDayKey,
  isPaused,
  streakSaverSilenced,
  streakState,
  type StreakPause,
} from '../src/settings/streak-pause'

const days = (...list: string[]) => new Set(list)

describe('streak pause ranges (CAL-005)', () => {
  it('validates day keys', () => {
    expect(isDayKey('2026-12-01')).toBe(true)
    expect(isDayKey('2026-02-30')).toBe(false)
    expect(isDayKey('2026-2-3')).toBe(false)
    expect(isDayKey(20261201)).toBe(false)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('creates a pause that starts today or later', () => {
    const r = createPause(
      { id: 'p', start: '2026-12-05', end: '2026-12-09', origin: 'user' },
      '2026-12-01',
    )
    expect(r).toEqual({ ok: true, pause: { id: 'p', start: '2026-12-05', end: '2026-12-09' } })
    expect(
      createPause({ id: 'p', start: '2026-12-01', end: '2026-12-01', origin: 'user' }, '2026-12-01')
        .ok,
    ).toBe(true)
  })

  it('refuses a pause that starts in the past (no retroactive repair)', () => {
    const r = createPause(
      { id: 'p', start: '2026-11-30', end: '2026-12-03', origin: 'user' },
      '2026-12-01',
    )
    expect(r).toEqual({ ok: false, reason: 'starts-in-the-past' })
  })

  it('refuses anything that is not created by the user', () => {
    for (const origin of ['calendar', 'location', 'religious-date', undefined]) {
      const r = createPause(
        { id: 'p', start: '2026-12-05', end: '2026-12-06', origin },
        '2026-12-01',
      )
      expect(r).toEqual({ ok: false, reason: 'origin-not-user' })
    }
  })

  it('refuses bad days, a reversed range and an overlap', () => {
    const base = { id: 'p', origin: 'user' as const }
    expect(createPause({ ...base, start: 'x', end: '2026-12-06' }, '2026-12-01')).toEqual({
      ok: false,
      reason: 'invalid-day',
    })
    expect(createPause({ ...base, start: '2026-12-06', end: '2026-12-05' }, '2026-12-01')).toEqual({
      ok: false,
      reason: 'end-before-start',
    })
    const existing: StreakPause[] = [{ id: 'a', start: '2026-12-05', end: '2026-12-09' }]
    expect(
      createPause({ ...base, start: '2026-12-09', end: '2026-12-12' }, '2026-12-01', existing),
    ).toEqual({ ok: false, reason: 'overlaps-existing' })
    expect(
      createPause({ ...base, start: '2026-12-10', end: '2026-12-12' }, '2026-12-01', existing).ok,
    ).toBe(true)
  })

  const pause: StreakPause[] = [{ id: 'a', start: '2026-12-03', end: '2026-12-05' }]

  it('a streak survives a covered missed day', () => {
    const studied = days('2026-12-01', '2026-12-02', '2026-12-06', '2026-12-07')
    const s = streakState(studied, pause, '2026-12-07')
    expect(s).toEqual({ length: 4, status: 'active', brokenOn: '2026-11-30' })
  })

  it('a streak breaks on an uncovered missed day', () => {
    const studied = days('2026-12-01', '2026-12-02', '2026-12-06', '2026-12-07')
    const s = streakState(studied, [], '2026-12-07')
    expect(s).toEqual({ length: 2, status: 'active', brokenOn: '2026-12-05' })
  })

  it('today is still open when nothing is studied yet', () => {
    const s = streakState(days('2026-12-05', '2026-12-04'), [], '2026-12-06')
    expect(s).toEqual({ length: 2, status: 'active', brokenOn: '2026-12-03' })
  })

  it('shows paused during the range and does not grow, studied or not', () => {
    const studied = days('2026-12-01', '2026-12-02', '2026-12-04')
    const s = streakState(studied, pause, '2026-12-04')
    expect(s.status).toBe('paused')
    expect(s.length).toBe(2)
    expect(streakState(studied, pause, '2026-12-05')).toMatchObject({ status: 'paused', length: 2 })
  })

  it('has no streak with nothing studied', () => {
    expect(streakState(days(), [], '2026-12-01')).toEqual({
      length: 0,
      status: 'none',
      brokenOn: null,
    })
  })

  it('silences the streak saver only on paused days', () => {
    expect(streakSaverSilenced('2026-12-04', pause)).toBe(true)
    expect(streakSaverSilenced('2026-12-06', pause)).toBe(false)
    expect(isPaused('2026-12-03', pause)).toBe(true)
    expect(isPaused('2026-12-05', pause)).toBe(true)
    expect(isPaused('2026-12-02', pause)).toBe(false)
  })

  it('stops walking at the limit', () => {
    const many = new Set<string>()
    for (let i = 0; i < 50; i += 1) many.add(addDays('2026-12-01', -i))
    expect(streakState(many, [], '2026-12-01', 10).length).toBe(10)
  })
})
