import { describe, expect, it } from 'vitest'
import { claimDailyReminder, LAST_FIRE_KEY, releaseDailyReminder } from '@/lib/daily-reminder'

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('daily reminder claim', () => {
  it('first claim of a day returns true and stores the day', () => {
    const s = fakeStorage()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-29')
  })

  it('second claim the same day returns false', () => {
    const s = fakeStorage()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(claimDailyReminder(s, '2026-11-29')).toBe(false)
  })

  it('claim on a new day returns true', () => {
    const s = fakeStorage({ [LAST_FIRE_KEY]: '2026-11-28' })
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-29')
  })

  it('release removes the key only when it equals the day, so a failed delivery frees the day', () => {
    const s = fakeStorage()
    claimDailyReminder(s, '2026-11-29')
    releaseDailyReminder(s, '2026-11-29')
    expect(s.getItem(LAST_FIRE_KEY)).toBeNull()
    expect(claimDailyReminder(s, '2026-11-29')).toBe(true)
  })

  it("release after another day's claim leaves it alone", () => {
    const s = fakeStorage({ [LAST_FIRE_KEY]: '2026-11-30' })
    releaseDailyReminder(s, '2026-11-29')
    expect(s.getItem(LAST_FIRE_KEY)).toBe('2026-11-30')
  })
})
