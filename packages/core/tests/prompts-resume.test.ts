/**
 * NDG-002. The entry points at `tests/resume.test.ts`, which already holds the RSM-008 contract cases, so these live
 * under a name of their own rather than in a file that would then hold two areas.
 */

import { describe, expect, it } from 'vitest'
import { ABSENCE_DAYS, resumeSuggestion } from '../src/prompts/resume'

const place = { title: 'On Reading', percent: 42 }

describe('resume prompt (NDG-002)', () => {
  it('appears once per absence', () => {
    const first = resumeSuggestion(
      { daysAway: ABSENCE_DAYS, shownForThisAbsence: false, enabled: true },
      place,
    )
    expect(first.show).toBe(true)
    expect(first.params).toEqual({ title: 'On Reading', percent: '42' })
    const again = resumeSuggestion(
      { daysAway: ABSENCE_DAYS, shownForThisAbsence: true, enabled: true },
      place,
    )
    expect(again.show).toBe(false)
  })

  it('stays quiet before the absence is long enough', () => {
    expect(
      resumeSuggestion(
        { daysAway: ABSENCE_DAYS - 1, shownForThisAbsence: false, enabled: true },
        place,
      ).show,
    ).toBe(false)
  })

  it('can be turned off', () => {
    expect(
      resumeSuggestion({ daysAway: 30, shownForThisAbsence: false, enabled: false }, place).show,
    ).toBe(false)
  })

  it('says where and how far, not how long the reader was gone', () => {
    const suggestion = resumeSuggestion(
      { daysAway: 30, shownForThisAbsence: false, enabled: true },
      place,
    )
    expect(Object.keys(suggestion.params).sort()).toEqual(['percent', 'title'])
  })
})
