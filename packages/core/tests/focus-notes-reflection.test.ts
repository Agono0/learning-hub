/** The optional end of session reflection (AMB-2601). */
import { describe, expect, it } from 'vitest'
import {
  REFLECTION_TIMEOUT_SECONDS,
  affectsRecord,
  afterTimeout,
  promptShape,
  shouldShow,
  skip,
  whenDisabled,
} from '../src/focus/notes/reflection'

describe('AMB-2601 reflection', () => {
  it('is one field with a first class skip and no rating', () => {
    expect(promptShape()).toEqual({ fields: 1, skipIsFirstClass: true, asksForRating: false })
  })

  it('records nothing when skipped', () => {
    expect(skip()).toEqual({ shown: true, saved: null, skipRecorded: false })
  })

  it('appears once per session', () => {
    expect(shouldShow({ enabled: true, alreadyShownThisSession: false })).toBe(true)
    expect(shouldShow({ enabled: true, alreadyShownThisSession: true })).toBe(false)
  })

  it('never appears when reflections are off', () => {
    expect(whenDisabled()).toEqual({ shown: false, asksAgain: false })
    expect(shouldShow({ enabled: false, alreadyShownThisSession: false })).toBe(false)
  })

  it('dismisses after the timeout and saves nothing', () => {
    expect(afterTimeout(REFLECTION_TIMEOUT_SECONDS - 1).dismissed).toBe(false)
    expect(afterTimeout(REFLECTION_TIMEOUT_SECONDS)).toEqual({ dismissed: true, saved: null })
  })

  it('never touches the record, stats or streaks', () => {
    expect(affectsRecord()).toBe(false)
  })
})
