import { describe, expect, it } from 'vitest'
import { formatLeft, timerFromRoom } from '@/lib/shared-timer-view'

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
  it('formats time left with locale digits', () => {
    expect(formatLeft(65_000, 'en')).toBe('1:05')
    expect(formatLeft(3_661_000, 'en')).toBe('1:01:01')
    expect(formatLeft(-5, 'en')).toBe('0:00')
    expect(formatLeft(65_000, 'ar-EG')).toBe('١:٠٥')
  })
})
