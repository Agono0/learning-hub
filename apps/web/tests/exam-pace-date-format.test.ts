/**
 * The planner shows the exam date the way the person chose to read dates.
 *
 * `ExamPaceLines` used to print the API's raw ISO string, so the date format
 * control in settings changed nothing on any screen. This test renders one
 * exam date under two stored formats and requires two different strings, which
 * is the smallest proof that the preference reaches a surface rather than only
 * the preview under the dropdown.
 *
 * `prefs` is passed in because the hook that resolves stored preferences only
 * swaps to the stored value after mount, and these tests render on the server.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { resolveCalendarPrefs } from '@learning-hub/core/settings/calendar-prefs'
import { ExamPaceLines } from '../src/components/planner/ExamPaceLines'

const pace = {
  courseId: 1,
  examTitle: 'Stats final',
  examDate: '2027-03-04T09:00:00.000Z',
  state: 'on-pace',
  remainingMinutes: 120,
  remainingLessons: 4,
  estimatedLessons: 0,
  medianMinutes: 0,
  studyDaysLeft: 30,
  minutesPerDay: 4,
  capacityPerDay: 30,
  deficitPerDay: 0,
  overPercent: 0,
  change: null,
} as const

const html = (dateFormat: string) =>
  renderToString(
    React.createElement(ExamPaceLines, {
      paces: [pace],
      prefs: resolveCalendarPrefs({ dateFormat, timezone: 'UTC' }, 'en', 'UTC'),
    }),
  ).replace(/<!-- -->/g, '')

describe('ExamPaceLines date format', () => {
  it('renders the exam date in the chosen order rather than the raw ISO string', () => {
    const dmy = html('dmy')
    expect(dmy).toContain('04/03/2027')
    expect(dmy).not.toContain('2027-03-04T09:00:00.000Z')
  })

  it('gives two different strings for two stored formats', () => {
    expect(html('dmy')).not.toEqual(html('mdy'))
    expect(html('mdy')).toContain('03/04/2027')
    expect(html('ymd')).toContain('2027-03-04')
  })
})
