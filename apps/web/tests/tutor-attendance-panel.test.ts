/** Helpers and server render for the tutoring attendance panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes'
import { LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/ar'
import {
  AttendanceRow,
  ATTEND_ERROR_KEYS,
  attendErrorKey,
  isUpcoming,
  parseCapInput,
} from '../src/components/TutorAttendancePanel'
import type { SessionView } from '../src/components/TutorSessionsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const session: SessionView = {
  id: 's1',
  role: 'tutor',
  other: 'ann',
  course: 'Math',
  topic: null,
  startsAt: 1_000_000,
  endsAt: 2_000_000,
  state: 'scheduled',
  reportFiled: false,
}

describe('attendErrorKey', () => {
  it('maps every refusal the attendance route returns and falls back plainly', () => {
    for (const code of Object.keys(ATTEND_ERROR_KEYS)) {
      expect(attendErrorKey(code)).toBe(ATTEND_ERROR_KEYS[code])
    }
    expect(attendErrorKey('nope')).toBe('l9.attend.err.generic')
    expect(attendErrorKey(undefined)).toBe('l9.attend.err.generic')
  })
  it('has an English and Arabic line for every key it can return', () => {
    for (const key of [...Object.values(ATTEND_ERROR_KEYS), 'l9.attend.err.generic']) {
      expect(LANE_EN[key], key).toBeTruthy()
      expect(LANE_AR[key], key).toBeTruthy()
    }
  })
})

describe('parseCapInput', () => {
  it('reads empty as no limit and 1 to 50 as a limit', () => {
    expect(parseCapInput('')).toEqual({ ok: true, cap: null })
    expect(parseCapInput(' 5 ')).toEqual({ ok: true, cap: 5 })
    expect(parseCapInput('50')).toEqual({ ok: true, cap: 50 })
  })
  it('refuses zero, over 50, decimals and words', () => {
    for (const bad of ['0', '51', '2.5', 'abc', '-1', '100']) {
      expect(parseCapInput(bad)).toEqual({ ok: false })
    }
  })
})

describe('isUpcoming', () => {
  it('is true before the end and false after it or when missed', () => {
    expect(isUpcoming(session, 1_500_000)).toBe(true)
    expect(isUpcoming(session, 2_000_000)).toBe(false)
    expect(isUpcoming({ ...session, state: 'missed' }, 1_500_000)).toBe(false)
  })
})

describe('AttendanceRow', () => {
  it('renders join and cancel in English', () => {
    const out = html(
      React.createElement(AttendanceRow, {
        session,
        t: createTranslator('en'),
        locale: 'en',
        busy: false,
        onJoin: () => undefined,
        onCancel: () => undefined,
      }),
    )
    expect(out).toContain('Join room')
    expect(out).toContain('Cancel booking')
  })
  it('renders the Arabic labels', () => {
    const out = html(
      React.createElement(AttendanceRow, {
        session,
        t: createTranslator('ar'),
        locale: 'ar',
        busy: true,
        onJoin: () => undefined,
        onCancel: () => undefined,
      }),
    )
    expect(out).toContain('انضم إلى الغرفة')
    expect(out).toContain('إلغاء الحجز')
    expect(out).toContain('disabled')
  })
})
