/** What is recorded about an interruption (spec 08 file 29, AMB-2905). */
import { describe, expect, it } from 'vitest'
import {
  DIAGNOSTIC_TYPE_RETENTION_HOURS,
  RECORD_FIELDS,
  addInterruption,
  awayTimeFraming,
  deletedWithSession,
  emptyRecord,
  forbiddenFieldPresent,
  typeIsSynced,
} from '../src/focus/resume/interruption-record'

describe('the record', () => {
  it('keeps a count, a total and a longest, and nothing else', () => {
    expect(RECORD_FIELDS).toEqual(['count', 'totalAwaySeconds', 'longestAwaySeconds'])
    let record = emptyRecord()
    record = addInterruption(record, 20)
    record = addInterruption(record, 90)
    expect(record).toEqual({ count: 2, totalAwaySeconds: 110, longestAwaySeconds: 90 })
  })

  it('has no field for a type, an app, a contact or a call', () => {
    expect(forbiddenFieldPresent([...RECORD_FIELDS])).toEqual([])
    expect(forbiddenFieldPresent(['count', 'type'])).toEqual(['type'])
    expect(forbiddenFieldPresent(['contact', 'appName', 'notification'])).toEqual([
      'contact',
      'appName',
      'notification',
    ])
  })

  it('keeps the type local for a day and never syncs it', () => {
    expect(DIAGNOSTIC_TYPE_RETENTION_HOURS).toBe(24)
    expect(typeIsSynced()).toBe(false)
  })
})

describe('how it is shown', () => {
  it('frames away time as time, not as a score or a deduction', () => {
    expect(awayTimeFraming()).toBe('time')
  })

  it('goes when the session record goes', () => {
    expect(deletedWithSession()).toBe(true)
  })
})
