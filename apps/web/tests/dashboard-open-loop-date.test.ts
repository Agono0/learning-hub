/**
 * #3188: an exam loop's context line was a raw ISO date.
 *
 * `apps/web/src/server/handlers/dashboard/route.ts` built exam loops with `context: e.date`, and the
 * systems dashboard printed that string through `bidi(loop.context)`, so the card read `2026-12-11`
 * in English and in Arabic alike: no weekday, no month name, no locale order and no numerals
 * preference. The handler now sends the day as `examDate` and the surface formats it.
 *
 * This holds the formatting: the day is a date in the reader's language, in the reader's digits, and
 * a lesson's course title is passed through untouched.
 */
import { describe, expect, it } from 'vitest'
import { loopDetail, makeDashCopy } from '../src/lib/dashboard-copy'

const exam = { kind: 'exam' as const, context: '', examDate: '2026-12-11' }
const lesson = { kind: 'lesson' as const, context: 'Statistics', examDate: undefined }

describe('an open loop’s context line', () => {
  it('prints an exam day as a date, not the stored string', () => {
    const line = loopDetail(exam, makeDashCopy('en', 'auto'))
    expect(line).not.toBe('2026-12-11')
    expect(line).toContain('2026')
    expect(line).toContain('Dec')
  })

  it('prints the day in Arabic for an Arabic reader', () => {
    const line = loopDetail(exam, makeDashCopy('ar', 'auto'))
    expect(line).not.toBe('2026-12-11')
    expect(line).toMatch(/[\u0600-\u06FF]/)
  })

  it('follows the stored numerals preference', () => {
    const arab = loopDetail(exam, makeDashCopy('ar', 'arab'))
    expect(arab).toMatch(/[\u0660-\u0669]/)
    const latin = loopDetail(exam, makeDashCopy('ar', 'latn'))
    expect(latin).toMatch(/2026/)
    expect(latin).not.toMatch(/[\u0660-\u0669]/)
  })

  it('leaves a lesson’s course title alone', () => {
    expect(loopDetail(lesson, makeDashCopy('ar', 'arab'))).toBe('Statistics')
  })
})
