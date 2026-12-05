import { describe, expect, it } from 'vitest'
import {
  canReadStudyRecord,
  canRemoveComment,
  inQuietWindow,
  ownerQueue,
  recordOwnerAction,
  validQuietWindow,
} from '../src/young/supervisor'

describe('young members supervisor tools (COL-902)', () => {
  it('puts reported items first, then the rest in time order', () => {
    const items = [{ id: 'a', t: 3 }, { id: 'b', t: 1 }, { id: 'c', t: 2 }]
    const out = ownerQueue(items, new Set(['c']), (x) => x.t)
    expect(out.map((x) => x.id)).toEqual(['c', 'b', 'a'])
  })

  it('lets only an owner remove a comment', () => {
    expect(canRemoveComment('owner')).toBe(true)
    expect(canRemoveComment('editor')).toBe(false)
  })

  it('keeps private study records to the learner, even from owners', () => {
    expect(canReadStudyRecord({ ownerId: 'u1', private: true }, { id: 'u2' })).toBe(false)
    expect(canReadStudyRecord({ ownerId: 'u1', private: true }, { id: 'u1' })).toBe(true)
    expect(canReadStudyRecord({ ownerId: 'u1', private: false }, { id: 'u1' })).toBe(false)
  })

  it('validates quiet hours as whole hours from 0 to 23 with start not equal to end', () => {
    expect(validQuietWindow({ startHour: 21, endHour: 7 })).toBe(true)
    expect(validQuietWindow({ startHour: 7, endHour: 7 })).toBe(false)
    expect(validQuietWindow({ startHour: 24, endHour: 1 })).toBe(false)
    expect(validQuietWindow({ startHour: 1.5, endHour: 3 })).toBe(false)
  })

  it('handles quiet windows that cross midnight', () => {
    expect(inQuietWindow(22, { startHour: 21, endHour: 7 })).toBe(true)
    expect(inQuietWindow(3, { startHour: 21, endHour: 7 })).toBe(true)
    expect(inQuietWindow(12, { startHour: 21, endHour: 7 })).toBe(false)
    expect(inQuietWindow(7, { startHour: 21, endHour: 7 })).toBe(false)
    expect(inQuietWindow(10, { startHour: 9, endHour: 17 })).toBe(true)
    expect(inQuietWindow(8, { startHour: 9, endHour: 17 })).toBe(false)
  })

  it('records every owner action', () => {
    expect(recordOwnerAction('u1', 'young_mode.on', 5)).toEqual({
      actorId: 'u1', action: 'young_mode.on', at: 5,
    })
  })
})
