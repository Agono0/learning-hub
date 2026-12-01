/** When a habit is missed (spec 08 file 33, AMB-403). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_HABIT_COPY,
  completionShownInScene,
  habitCopyViolations,
  missedHabitEffects,
  prohibitedTermsTest,
  sceneSettingsIndependentOfCompletion,
  whereMissAppears,
} from '../src/focus/habit-link/missed'

describe('a missed habit', () => {
  it('changes nothing in the focus view', () => {
    expect(missedHabitEffects()).toEqual({
      sceneChange: false,
      sound: false,
      badge: false,
      dimmed: false,
    })
    expect(completionShownInScene()).toBe(false)
  })

  it('keeps the attached scene settings the same', () => {
    expect(sceneSettingsIndependentOfCompletion(true)).toBe(true)
    expect(sceneSettingsIndependentOfCompletion(false)).toBe(true)
  })

  it('appears only in the habit list the user opened', () => {
    expect(whereMissAppears()).toBe('habit-list')
  })
})

describe('the copy', () => {
  it('refuses streak and lapse wording', () => {
    expect(habitCopyViolations('Your streak ended.')).toEqual(['streak'])
    expect(habitCopyViolations('Read for 20 minutes tonight.')).toEqual([])
    expect(PROHIBITED_HABIT_COPY).toContain('back on track')
  })

  it('runs the shared prohibited terms test', () => {
    expect(prohibitedTermsTest('You fell off this week.')).toEqual(['fell off'])
  })
})
