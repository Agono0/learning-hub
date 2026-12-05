/**
 * Which calendar day a completion belongs to, across midnight (#3143).
 *
 * The zone is Africa/Cairo: the reader's own, UTC+2 in winter and UTC+3 in summer. A UTC prefix of
 * `doneAt` gets both boundary cases wrong, and a fixed offset would pass the winter pair and fail
 * the summer one - so the two pairs together prove the conversion is a real zone conversion and not
 * arithmetic on the string.
 */
import { describe, expect, it } from 'vitest'
import { doneDayInZone } from '../src/tasks/day'

describe('the day a completion belongs to', () => {
  it('is the reader calendar day on both sides of local midnight, in winter', () => {
    // 21:30Z is 23:30 in Cairo (UTC+2) on the 5th: still the 5th.
    expect(doneDayInZone('2026-12-05T21:30:00.000Z', 'Africa/Cairo')).toBe('2026-12-05')
    // 22:30Z is 00:30 on the 6th: the UTC prefix would say the 5th, and that is the defect.
    expect(doneDayInZone('2026-12-05T22:30:00.000Z', 'Africa/Cairo')).toBe('2026-12-06')
  })

  it('follows the summer offset rather than a fixed +2', () => {
    // July: Cairo is UTC+3, so 21:30Z is already 00:30 on the 2nd.
    expect(doneDayInZone('2026-07-01T21:30:00.000Z', 'Africa/Cairo')).toBe('2026-07-02')
    expect(doneDayInZone('2026-07-01T20:30:00.000Z', 'Africa/Cairo')).toBe('2026-07-01')
  })

  it('matches the UTC prefix only when the zone is UTC', () => {
    expect(doneDayInZone('2026-12-05T22:30:00.000Z', 'UTC')).toBe('2026-12-05')
  })

  it('has no day for a task that is not done, or a stamp that is not a time', () => {
    expect(doneDayInZone(null, 'Africa/Cairo')).toBeNull()
    expect(doneDayInZone(undefined, 'Africa/Cairo')).toBeNull()
    expect(doneDayInZone('', 'Africa/Cairo')).toBeNull()
    expect(doneDayInZone('not a time', 'Africa/Cairo')).toBeNull()
  })
})
