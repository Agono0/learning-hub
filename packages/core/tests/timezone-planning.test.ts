import { describe, expect, it } from 'vitest'
import {
  CLOCK_DRIFT_BOUND_MINUTES,
  clockDrift,
  deviceOffsetMinutes,
  deviceZoneLine,
  planningDayKey,
  recordStamp,
  zoneDayKey,
  zoneOffsetEastMinutes,
  zonesDiffer,
} from '../src/planner/timezone'
import {
  effectiveExamZone,
  examInstant,
  examReminder,
  examTimes,
  lastStudyDay,
  wallClockToInstant,
  zoneWasStated,
} from '../src/exam-prep/timezone'

/**
 * Every test here uses real zones through Intl, never a fixed offset and never a mocked
 * clock. A mocked clock cannot see the failure these features exist for, which is a zone
 * whose offset changes under a person mid-plan.
 */
const CAIRO = 'Africa/Cairo'
const TOKYO = 'Asia/Tokyo'
const LONDON = 'Europe/London'
const LA = 'America/Los_Angeles'

describe('PLN-275 the planning zone decides the day, not the device', () => {
  it('reads real offsets from real zones', () => {
    // Cairo is UTC+2 in winter; Tokyo is UTC+9 all year; London is UTC+0 in January.
    expect(zoneOffsetEastMinutes(new Date('2026-01-15T12:00:00Z'), CAIRO)).toBe(120)
    expect(zoneOffsetEastMinutes(new Date('2026-01-15T12:00:00Z'), TOKYO)).toBe(540)
    expect(zoneOffsetEastMinutes(new Date('2026-01-15T12:00:00Z'), LONDON)).toBe(0)
  })

  it('follows a real daylight-saving shift instead of assuming a fixed offset', () => {
    // London moves from UTC+0 to UTC+1 on 2026-03-29; the same zone, two offsets.
    expect(zoneOffsetEastMinutes(new Date('2026-03-01T12:00:00Z'), LONDON)).toBe(0)
    expect(zoneOffsetEastMinutes(new Date('2026-04-01T12:00:00Z'), LONDON)).toBe(60)
  })

  it('gives both devices the same day key for the same instant', () => {
    // 22:30 UTC on the 14th is already the 15th in Cairo and the 15th in Tokyo: same day.
    const instant = new Date('2026-01-14T22:30:00Z')
    expect(planningDayKey(instant, CAIRO)).toBe(planningDayKey(instant, TOKYO))
    expect(planningDayKey(instant, CAIRO)).toBe('2026-01-15')
    // And an instant where they do NOT agree: 21:00 UTC is the 14th in Cairo, the 15th in Tokyo.
    const edge = new Date('2026-01-14T21:00:00Z')
    expect(zoneDayKey(edge, CAIRO)).toBe('2026-01-14')
    expect(zoneDayKey(edge, TOKYO)).toBe('2026-01-15')
  })

  it('keeps the device offset beside the record without letting it move the day', () => {
    const instant = new Date('2026-01-14T22:30:00Z')
    const cairoLaptop = recordStamp(instant, CAIRO, CAIRO)
    const tokyoPhone = recordStamp(instant, CAIRO, TOKYO)
    expect(cairoLaptop.planningDay).toBe(tokyoPhone.planningDay)
    expect(cairoLaptop.planningDay).toBe('2026-01-15')
    // The offsets differ and are recorded, because that is the diagnostic value.
    expect(cairoLaptop.deviceOffsetMinutes).toBe(120)
    expect(tokyoPhone.deviceOffsetMinutes).toBe(540)
    expect(cairoLaptop.createdAt).toBe(tokyoPhone.createdAt)
  })

  it('says the device line only when the zones differ', () => {
    expect(deviceZoneLine(CAIRO, CAIRO)).toBeNull()
    const line = deviceZoneLine(CAIRO, TOKYO)
    expect(line).toContain(TOKYO)
    expect(line).toContain(CAIRO)
    expect(zonesDiffer(CAIRO, TOKYO)).toBe(true)
  })

  it('warns about a clock past the stated bound and blocks nothing', () => {
    const server = new Date('2026-01-15T12:00:00Z')
    const close = clockDrift(server, new Date('2026-01-15T12:03:00Z'))
    expect(close.beyondBound).toBe(false)
    expect(close.warning).toBeNull()
    expect(close.driftMinutes).toBe(3)

    const wrong = clockDrift(server, new Date('2026-01-15T12:41:00Z'))
    expect(CLOCK_DRIFT_BOUND_MINUTES).toBe(5)
    expect(wrong.beyondBound).toBe(true)
    expect(wrong.driftMinutes).toBe(41)
    // A warning is a string, not a thrown error and not a lock: nothing here can block work.
    expect(wrong.warning).toContain('41')
  })
})

describe('PLN-272 an exam in another zone', () => {
  const tokyoExam = { date: '2026-03-10', time: '09:00', timeZone: TOKYO }

  it('turns a wall clock in a zone into the instant the countdown counts to', () => {
    // 09:00 in Tokyo (UTC+9) is 00:00 UTC.
    expect(examInstant(tokyoExam, CAIRO)).toBe(Date.parse('2026-03-10T00:00:00Z'))
    expect(wallClockToInstant('2026-03-10', '09:00', TOKYO)).toBe(
      Date.parse('2026-03-10T00:00:00Z'),
    )
  })

  it('keeps the exam instant when the person is in another zone', () => {
    const inCairo = examInstant(tokyoExam, CAIRO)
    const inLondon = examInstant(tokyoExam, LONDON)
    expect(inCairo).toBe(inLondon)
  })

  it('shows both times, each labelled with its zone', () => {
    const times = examTimes(tokyoExam, CAIRO)
    expect(times.examLine).toContain('09:00')
    expect(times.examLine).toContain(TOKYO)
    expect(times.localLine).toContain('02:00') // 00:00 UTC is 02:00 in Cairo in March
    expect(times.localLine).toContain(CAIRO)
    expect(times.zoneNote).toBeNull()
  })

  it('states the different-day case when the two zones disagree', () => {
    // 20:00 in Los Angeles on the 10th is 03:00 on the 11th in Cairo.
    const exam = { date: '2026-03-10', time: '20:00', timeZone: LA }
    const times = examTimes(exam, CAIRO)
    expect(times.dayLine).not.toBeNull()
    expect(times.dayLine).toContain('11')
    // And a same-day case stays quiet rather than printing a line that says nothing.
    expect(examTimes(tokyoExam, CAIRO).dayLine).toBeNull()
  })

  it('labels an unstated zone as an assumption instead of guessing silently', () => {
    const unstated = { date: '2026-03-10', time: '09:00', timeZone: null }
    expect(zoneWasStated(unstated)).toBe(false)
    expect(effectiveExamZone(unstated, CAIRO)).toBe(CAIRO)
    const times = examTimes(unstated, CAIRO)
    expect(times.zoneNote).toContain(CAIRO)
    expect(times.instant).toBe(examInstant({ ...unstated, timeZone: CAIRO }, CAIRO))
  })

  it('puts the last study day on the day before the exam in the person own zone', () => {
    // The exam is 20:00 on the 10th in Los Angeles, which is 03:00 on the 11th in Cairo. So the
    // exam is "the 10th" to the person in LA and "the 11th" to the person in Cairo, and their
    // last study days differ by a day: the 9th and the 10th respectively.
    const exam = { date: '2026-03-10', time: '20:00', timeZone: LA }
    expect(examInstant(exam, CAIRO)).toBe(Date.parse('2026-03-11T03:00:00Z'))
    expect(lastStudyDay(exam, LA)).toBe('2026-03-09')
    expect(lastStudyDay(exam, CAIRO)).toBe('2026-03-10')
  })

  it('fires the reminder in the person zone and states the exam zone in its body', () => {
    const reminder = examReminder(tokyoExam, CAIRO, 60)
    expect(reminder.fireAt).toBe(Date.parse('2026-03-09T23:00:00Z'))
    expect(reminder.body).toContain(TOKYO)
    expect(reminder.body).toContain(CAIRO)
    expect(reminder.body).toContain('09:00')
  })

  it('handles the DST hour the exam might sit in', () => {
    // London's clocks move forward at 01:00 UTC on 2026-03-29; an exam at 09:00 London on the
    // 30th is 08:00 UTC, one hour earlier than the same wall clock on the 28th.
    const afterShift = wallClockToInstant('2026-03-30', '09:00', LONDON)
    const beforeShift = wallClockToInstant('2026-03-28', '09:00', LONDON)
    expect(afterShift).toBe(Date.parse('2026-03-30T08:00:00Z'))
    expect(beforeShift).toBe(Date.parse('2026-03-28T09:00:00Z'))
  })
})
