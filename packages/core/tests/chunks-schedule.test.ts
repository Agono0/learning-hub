import { describe, expect, it } from 'vitest'
import { dueState, reminderTarget, spreadParts } from '../src/chunks/schedule'

const parts = [{ id: 'A' }, { id: 'B' }, { id: 'C' }]

describe('part goals and scheduling (18.61 TKN-002)', () => {
  it('spreads the parts evenly and lands the last one on the last day', () => {
    expect(spreadParts(parts, '2026-12-02', '2026-12-04')).toEqual([
      { partId: 'A', day: '2026-12-02' },
      { partId: 'B', day: '2026-12-03' },
      { partId: 'C', day: '2026-12-04' },
    ])
  })

  it('puts more than one part on a day rather than pushing past the end', () => {
    expect(spreadParts(parts, '2026-12-02', '2026-12-03')).toEqual([
      { partId: 'A', day: '2026-12-02' },
      { partId: 'B', day: '2026-12-02' },
      { partId: 'C', day: '2026-12-03' },
    ])
  })

  it('a single day puts every part on it', () => {
    expect(spreadParts(parts, '2026-12-02', '2026-12-02').map((entry) => entry.day)).toEqual([
      '2026-12-02',
      '2026-12-02',
      '2026-12-02',
    ])
  })

  it('an end before the start still schedules rather than throwing', () => {
    expect(spreadParts(parts, '2026-12-02', '2026-12-01').map((entry) => entry.day)).toEqual([
      '2026-12-02',
      '2026-12-02',
      '2026-12-02',
    ])
  })

  it('refuses a day key that is not a day', () => {
    expect(() => spreadParts(parts, '2026-13-40', '2026-12-04')).toThrow(RangeError)
  })

  it('states how late a part is, and that it is due today', () => {
    expect(dueState('2026-12-02', '2026-12-05')).toEqual({
      key: 'l7c.chunks.overdue',
      params: { days: '3' },
      daysLate: 3,
    })
    expect(dueState('2026-12-05', '2026-12-05')).toEqual({
      key: 'l7c.chunks.dueToday',
      params: {},
      daysLate: 0,
    })
    expect(dueState('2026-12-09', '2026-12-05')).toEqual({ key: null, params: {}, daysLate: -4 })
  })

  it('names the reminder target a part reminder points at', () => {
    expect(reminderTarget('B')).toEqual({ kind: 'chunk-part', id: 'B' })
  })
})
