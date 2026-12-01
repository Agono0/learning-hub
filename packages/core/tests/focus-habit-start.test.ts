/** Starting a session from a habit (spec 08 file 33, AMB-401). */
import { describe, expect, it } from 'vitest'
import {
  dismissedScope,
  makeOffer,
  offerFor,
  offerLength,
  sessionSubject,
  untickEndsSession,
} from '../src/focus/habit-link/habit-start'

const base = {
  hasScene: true,
  sessionRunning: false,
  dismissedForCheckIn: false,
  sharedView: false,
}

describe('the offer', () => {
  it('appears after a tick on a habit with a scene', () => {
    expect(offerFor(base)).toBe(true)
  })

  it('stays away with no scene, a running session, a dismissal or a shared view', () => {
    expect(offerFor({ ...base, hasScene: false })).toBe(false)
    expect(offerFor({ ...base, sessionRunning: true })).toBe(false)
    expect(offerFor({ ...base, dismissedForCheckIn: true })).toBe(false)
    expect(offerFor({ ...base, sharedView: true })).toBe(false)
  })

  it('offers the habit target length, else the mode default', () => {
    expect(offerLength(20, 25)).toBe(20)
    expect(offerLength(null, 25)).toBe(25)
  })

  it('starts nothing without a confirmation', () => {
    expect(makeOffer({ habitId: 1, habitName: 'Read', minutes: 20 }).confirmed).toBe(false)
  })
})

describe('the session it starts', () => {
  it('records the habit name as the subject', () => {
    expect(sessionSubject('Read')).toEqual({ habitIdSubject: 'Read' })
  })

  it('survives an untick', () => {
    expect(untickEndsSession()).toBe(false)
  })

  it('keeps a dismissal for that check in only', () => {
    expect(dismissedScope()).toBe('this-check-in')
  })
})
