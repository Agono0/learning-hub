import { describe, expect, it } from 'vitest'
import {
  LOCK_COPY_BANNED_TERMS,
  LOCK_COPY_STRINGS,
  STATS_LOCK_FILTER_DEFAULT,
  auditLockCopy,
  creditedFocusMinutes,
  filterByLockUsage,
  lockRecord,
  weeklySummaryMentionsLock,
} from '../src/focus-lock/lock-reporting'

describe('honest lock reporting (AMB-1305)', () => {
  it('records the two lock facts and nothing else', () => {
    const record = lockRecord({ focusLock: true, endedEarly: true, elapsedMs: 1_500_000 })
    expect(record).toEqual({ focusLock: true, endedEarly: true })
    expect(Object.keys(record)).toHaveLength(2)
    expect(lockRecord({ elapsedMs: 0 })).toEqual({ focusLock: false, endedEarly: false })
  })

  it('credits the same time with and without the lock', () => {
    const elapsedMs = 25 * 60_000
    const locked = lockRecord({ focusLock: true, endedEarly: true, elapsedMs })
    const unlocked = lockRecord({ focusLock: false, endedEarly: true, elapsedMs })
    // The lock fields never reach the credit: only elapsed time does.
    expect(creditedFocusMinutes(elapsedMs)).toBe(25)
    expect(locked.focusLock).not.toBe(unlocked.focusLock)
    expect(creditedFocusMinutes(elapsedMs)).toBe(creditedFocusMinutes(elapsedMs))
    expect(creditedFocusMinutes(-1)).toBe(0)
    expect(creditedFocusMinutes(59_999)).toBe(0)
  })

  it('leaves the stats filter off by default', () => {
    expect(STATS_LOCK_FILTER_DEFAULT).toBe(false)
    const sessions = [{ focusLock: true }, { focusLock: false }, {}]
    expect(filterByLockUsage(sessions, STATS_LOCK_FILTER_DEFAULT)).toHaveLength(3)
    expect(filterByLockUsage(sessions, true)).toEqual([{ focusLock: true }])
  })

  it('keeps weekly summaries silent unless the filter is on', () => {
    expect(weeklySummaryMentionsLock(STATS_LOCK_FILTER_DEFAULT)).toBe(false)
    expect(weeklySummaryMentionsLock(true)).toBe(true)
  })

  it('passes the copy checklist and catches reproachful words', () => {
    expect(auditLockCopy(LOCK_COPY_STRINGS)).toEqual([])
    expect(LOCK_COPY_BANNED_TERMS).toContain('punishment')
    expect(auditLockCopy(['You quit too early'])).toEqual([
      { text: 'You quit too early', term: 'quit' },
    ])
    expect(auditLockCopy(['Commitment streak'])).toEqual([
      { text: 'Commitment streak', term: 'commitment' },
    ])
  })
})
