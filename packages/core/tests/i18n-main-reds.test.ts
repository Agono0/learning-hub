import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n/catalogs/registry'
import { formatMessage } from '../src/i18n/plural'

describe('keys that a lane and the legacy catalog both once defined', () => {
  // The lane (A15, route focus) already won at run time through the spread, so the legacy copies
  // were dead text. They were removed, and these pin the wording a person actually sees.
  it('en and ar show the lane wording for the focus history keys', () => {
    expect(CATALOGS.en['focus.history.title']).toBe('Session history')
    expect(CATALOGS.en['focus.history.empty']).toBe('No sessions yet')
    expect(CATALOGS.ar['focus.history.title']).toBe('سجل الجلسات')
    expect(CATALOGS.ar['focus.history.empty']).toBe('لا جلسات بعد')
  })
})

describe('exam profile question counts', () => {
  const en = (key: string, params: Record<string, number>) =>
    formatMessage(CATALOGS.en[key]!, params, 'en')
  it('en agrees the noun, and a range keeps both numbers', () => {
    expect(en('exam.profiles.questions', { count: 1 })).toBe('1 question')
    expect(en('exam.profiles.questions', { count: 5 })).toBe('5 questions')
    expect(en('exam.profiles.questionsRange', { min: 3, max: 5 })).toBe('3-5 questions')
  })
})
