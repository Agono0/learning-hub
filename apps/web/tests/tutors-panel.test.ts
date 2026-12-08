/** Server render and helpers for the tutoring panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  TutorCandidateRow,
  TutorWindowRow,
  TutorsPanel,
  clockLabel,
  clockMinutes,
  overlapForDetail,
  overlapLine,
  tutorErrorKey,
  weekdayName,
} from '../src/components/TutorsPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const noop = () => {}

describe('overlapForDetail', () => {
  const windows = [
    { id: 'tw_1', weekday: 1, startMin: 18 * 60, endMin: 19 * 60 },
    { id: 'tw_2', weekday: 3, startMin: 9 * 60, endMin: 10 * 60 },
  ]

  it('finds the window the refusal points at', () => {
    expect(overlapForDetail({ code: 'overlap', withId: 'tw_2' }, windows)?.id).toBe('tw_2')
  })

  it('says nothing for a refusal that is not an overlap', () => {
    expect(overlapForDetail({ code: 'too_short', withId: 'tw_1' }, windows)).toBeUndefined()
    expect(overlapForDetail({ code: 'overlap' }, windows)).toBeUndefined()
    expect(overlapForDetail(undefined, windows)).toBeUndefined()
  })

  it('says nothing when the id is not in the list', () => {
    expect(overlapForDetail({ code: 'overlap', withId: 'tw_9' }, windows)).toBeUndefined()
    expect(overlapForDetail({ code: 'overlap', withId: 'tw_1' }, undefined)).toBeUndefined()
  })
})

describe('overlapLine', () => {
  const clash = { id: 'tw_1', weekday: 1, startMin: 18 * 60, endMin: 19 * 60 }

  it('names the window it clashes with, in English', () => {
    const line = overlapLine(clash, 'en')
    expect(line.toLowerCase()).toContain('monday')
    expect(line).toContain('18:00')
    expect(line).toContain('19:00')
    expect(line).not.toContain('{')
  })

  it('names it in Arabic too, without leaving a placeholder', () => {
    const line = overlapLine(clash, 'ar')
    expect(line).toContain('18:00')
    expect(line).not.toContain('{')
    expect(line).not.toBe('l9.tutor.err.overlapNamed')
  })

  it('keeps a weekday name for every day of the week', () => {
    const names = [0, 1, 2, 3, 4, 5, 6].map((d) => weekdayName(d, 'en'))
    expect(new Set(names).size).toBe(7)
    expect(names[0]).toBe('Sunday')
    expect(names[6]).toBe('Saturday')
  })
})

describe('tutoring helpers', () => {
  it('writes the clock in the digits the reader chose, not always Latin', () => {
    // English keeps Western digits, and the padding is a Western zero.
    expect(clockLabel(0, 'en', 'latn')).toBe('00:00')
    expect(clockLabel(18 * 60 + 30, 'en', 'latn')).toBe('18:30')
    expect(clockLabel(23 * 60 + 59, 'en', 'latn')).toBe('23:59')
    // An Arabic-Indic reader gets Arabic-Indic digits, and the padding is their own zero: the
    // `padStart` this replaced wrote 18:05 as "١٨:0٥", one figure in two numbering systems.
    expect(clockLabel(0, 'ar', 'arab')).toBe('٠٠:٠٠')
    expect(clockLabel(18 * 60 + 30, 'ar', 'arab')).toBe('١٨:٣٠')
    expect(clockLabel(18 * 60 + 5, 'ar', 'arab')).toBe('١٨:٠٥')
    expect(clockLabel(23 * 60 + 59, 'ar', 'arab')).toBe('٢٣:٥٩')
    // An explicit preference wins over the locale in both directions.
    expect(clockLabel(18 * 60 + 30, 'ar', 'latn')).toBe('18:30')
    expect(clockLabel(18 * 60 + 30, 'en', 'arab')).toBe('١٨:٣٠')
    // The end of the day stays the end of the day rather than rolling over to 00:00.
    expect(clockLabel(24 * 60, 'en', 'latn')).toBe('24:00')
  })

  it('reads a clock back from a time input, which is a value and not text', () => {
    expect(clockMinutes('09:05')).toBe(545)
    expect(clockMinutes('18:30')).toBe(1110)
    expect(Number.isNaN(clockMinutes(''))).toBe(true)
  })

  it('maps each window rule to its own line and falls back plainly', () => {
    expect(tutorErrorKey('bad_time')).toBe('l9.tutor.err.bad_time')
    expect(tutorErrorKey('too_short')).toBe('l9.tutor.err.too_short')
    expect(tutorErrorKey('overlap')).toBe('l9.tutor.err.overlap')
    expect(tutorErrorKey('too_many')).toBe('l9.tutor.err.too_many')
    expect(tutorErrorKey('no_profile')).toBe('l9.tutor.err.no_profile')
    expect(tutorErrorKey(undefined)).toBe('l9.tutor.err.generic')
  })
})

describe('tutor rows', () => {
  it('shows a window as a day and two plain times', () => {
    const out = html(
      React.createElement(TutorWindowRow, {
        window: { id: 'w', weekday: 1, startMin: 1080, endMin: 1140 },
        t,
        onRemove: noop,
      }),
    )
    expect(out).toContain('Monday')
    expect(out).toContain('18:00')
    expect(out).toContain('19:00')
    expect(out).toContain('Remove')
  })

  it('shows a candidate as a name and the earliest time, and no figure beside it', () => {
    const out = html(
      React.createElement(TutorCandidateRow, {
        candidate: {
          tutorId: 'ann',
          earliestStart: Date.UTC(2026, 11, 1, 16, 0),
          taughtBefore: true,
        },
        locale: 'en',
        t,
      }),
    )
    expect(out).toContain('ann')
    expect(out).toContain('Earliest')
    expect(out).toContain('Has taught this course before')
    expect(out).not.toMatch(/rating|price|\$/)
  })

  it('reads a candidate window in the learner zone and names the tutor zone', () => {
    const out = html(
      React.createElement(TutorCandidateRow, {
        candidate: {
          tutorId: 'ann',
          earliestStart: Date.UTC(2026, 11, 1, 16, 0),
          taughtBefore: false,
          tutorZone: 'Africa/Cairo',
          windows: [
            { startsAt: Date.UTC(2026, 11, 1, 16, 0), endsAt: Date.UTC(2026, 11, 1, 17, 0) },
          ],
        },
        locale: 'en',
        t,
      }),
    )
    expect(out).toContain('tutor time')
    expect(out).toContain('Africa/Cairo')
    // The learner's clock and the tutor's clock differ, so both labels are on the line.
    expect(out).toContain('your time')
  })

  it('leaves the window lines out when the API sends no zone', () => {
    const out = html(
      React.createElement(TutorCandidateRow, {
        candidate: {
          tutorId: 'ann',
          earliestStart: Date.UTC(2026, 11, 1, 16, 0),
          taughtBefore: false,
        },
        locale: 'en',
        t,
      }),
    )
    expect(out).not.toContain('tutor time')
  })
})

describe('TutorsPanel', () => {
  it('opens with its intro and a real loading state', () => {
    const out = html(React.createElement(TutorsPanel, {}))
    expect(out).toContain(en('l9.tutor.intro'))
    expect(out).toContain('Loading your availability')
  })

  it('mirrors in Arabic', () => {
    const out = renderToString(React.createElement(TutorsPanel, { locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('الدعم الدراسي')
    expect(out).toContain('جارٍ تحميل أوقاتك')
  })
})
