/**
 * #3143: a task's completion belongs to the calendar day in the reader's zone, not to the UTC date
 * its `doneAt` instant starts with.
 */
import { describe, expect, it } from 'vitest'
import { completedOnDay } from '../src/repos/tasks-rollups'

describe('completedOnDay', () => {
  // 01:30 on 5 December in Cairo (UTC+2) is 23:30 on 4 December in UTC.
  const doneAt = '2026-12-04T23:30:00.000Z'

  it('files a 01:30 Cairo completion under the reader day, not the UTC date', () => {
    expect(completedOnDay(doneAt, '2026-12-05', 'Africa/Cairo')).toBe(true)
    expect(completedOnDay(doneAt, '2026-12-04', 'Africa/Cairo')).toBe(false)
  })

  it('west of UTC the next UTC day early hours still belong to the reader evening', () => {
    // 20:30 on 4 December in New York (UTC-5) is 01:30 on 5 December in UTC.
    const late = '2026-12-05T01:30:00.000Z'
    expect(completedOnDay(late, '2026-12-04', 'America/New_York')).toBe(true)
    expect(completedOnDay(late, '2026-12-05', 'America/New_York')).toBe(false)
  })

  it('agrees with the UTC prefix when the zone is UTC', () => {
    expect(completedOnDay(doneAt, '2026-12-04', 'UTC')).toBe(true)
  })

  it('a task with no completion stamp is on no day', () => {
    expect(completedOnDay(null, '2026-12-05', 'Africa/Cairo')).toBe(false)
    expect(completedOnDay(undefined, '2026-12-05', 'Africa/Cairo')).toBe(false)
    expect(completedOnDay('', '2026-12-05', 'Africa/Cairo')).toBe(false)
  })
})
