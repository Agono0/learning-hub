import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { formatLeft, timerFromRoom, timerRefusalKey } from '@/lib/shared-timer-view'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null },
  }
})
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})
const stored = (id: string, value: string) => store.set(id, JSON.stringify(value))

const room = {
  isBreak: false,
  timerExpiresAt: null as string | null,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
}

describe('shared timer view', () => {
  it('maps a room block to a running timer', () => {
    expect(timerFromRoom(room).status).toBe('idle')
    const end = Date.parse('2026-12-01T10:25:00Z')
    const t = timerFromRoom({ ...room, timerExpiresAt: new Date(end).toISOString() })
    expect(t).toMatchObject({
      status: 'running',
      durationMs: 25 * 60_000,
      startedAtMs: end - 25 * 60_000,
    })
    expect(
      timerFromRoom({ ...room, isBreak: true, timerExpiresAt: new Date(end).toISOString() })
        .durationMs,
    ).toBe(5 * 60_000)
    expect(timerFromRoom({ ...room, timerExpiresAt: 'junk' }).status).toBe('idle')
  })
  it('formats time left in Latin digits by default', () => {
    expect(formatLeft(65_000)).toBe('1:05')
    expect(formatLeft(3_661_000)).toBe('1:01:01')
    expect(formatLeft(-5)).toBe('0:00')
  })
  it('keeps Latin digits on the Arabic locales, including ar-EG', () => {
    for (const locale of ['ar', 'ar-EG']) {
      stored('language.locale', locale)
      expect(formatLeft(65_000)).toBe('1:05')
      expect(formatLeft(3_661_000)).toBe('1:01:01')
    }
  })
  it('switches digits only through the stored numerals setting', () => {
    stored('language.locale', 'ar')
    stored('language.numerals', 'arab')
    expect(formatLeft(65_000)).toBe('١:٠٥')
  })
})

describe('server-owned timer and refusals', () => {
  const running = {
    status: 'running' as const,
    startedAtMs: 1_000_000,
    durationMs: 25 * 60_000,
    remainingAtPauseMs: null,
    pausedBy: null,
    startedBy: 'p1',
    permission: 'host' as const,
  }

  it('prefers the room object timer over the legacy expiry instant', () => {
    const t = timerFromRoom({ ...room, timer: running, timerExpiresAt: 'junk' })
    expect(t).toEqual(running)
  })

  it('maps a refusal code to its catalog key, defaulting to host-only', () => {
    expect(timerRefusalKey('not-allowed')).toBe('rooms.timer.refused.notAllowed')
    expect(timerRefusalKey('not-running')).toBe('rooms.timer.refused.notRunning')
    expect(timerRefusalKey('not-paused')).toBe('rooms.timer.refused.notPaused')
    expect(timerRefusalKey('bad-duration')).toBe('rooms.timer.refused.badDuration')
    expect(timerRefusalKey('something-new')).toBe('rooms.timer.refused.notAllowed')
  })
})
