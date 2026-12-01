/**
 * NTI-104: the app shell mounts two bells (sidebar and phone bar). Only one of them may
 * deliver the day's OS reminder, including when they mount in the same tick and when
 * their storage handles are not the same object.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  claimDailyReminder,
  LAST_FIRE_KEY,
  releaseDailyReminder,
  resetDailyReminderClaims,
} from '@/lib/daily-reminder'

function storage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

/** A storage that throws the way a browser in private mode can. */
const hostileStorage = {
  getItem: () => {
    throw new Error('denied')
  },
  setItem: () => {
    throw new Error('denied')
  },
  removeItem: () => {
    throw new Error('denied')
  },
}

const DAY = '2026-12-01'

describe('two mounted bells', () => {
  beforeEach(() => resetDailyReminderClaims())

  it('fires once when both mount in the same tick against one storage', () => {
    const s = storage()
    const sidebar = claimDailyReminder(s, DAY)
    const phoneBar = claimDailyReminder(s, DAY)
    expect([sidebar, phoneBar]).toEqual([true, false])
  })

  it('fires once even when each bell holds its own storage object', () => {
    const sidebar = claimDailyReminder(storage(), DAY)
    const phoneBar = claimDailyReminder(storage(), DAY)
    expect([sidebar, phoneBar]).toEqual([true, false])
  })

  it('fires once when storage is unavailable, and does not throw', () => {
    expect(claimDailyReminder(hostileStorage, DAY)).toBe(true)
    expect(claimDailyReminder(hostileStorage, DAY)).toBe(false)
  })

  it('lets the other bell fire after a failed delivery released the day', () => {
    const s = storage()
    expect(claimDailyReminder(s, DAY)).toBe(true)
    releaseDailyReminder(s, DAY)
    expect(claimDailyReminder(s, DAY)).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe(DAY)
  })

  it('still refuses a day another tab already claimed in storage', () => {
    const s = storage({ [LAST_FIRE_KEY]: DAY })
    expect(claimDailyReminder(s, DAY)).toBe(false)
  })

  it('does not let a stale claim from yesterday block today', () => {
    const s = storage({ [LAST_FIRE_KEY]: '2026-11-30' })
    expect(claimDailyReminder(s, DAY)).toBe(true)
    expect(s.getItem(LAST_FIRE_KEY)).toBe(DAY)
  })
})
