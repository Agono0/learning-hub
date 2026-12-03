/** What time of day is not (spec 08 file 30, AMB-3006). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_TIME_COPY,
  WINDOW_SETTING_LABEL,
  infersRoutine,
  prohibitedTermsTest,
  sceneNameClaimsBenefit,
  timeCopyViolations,
  usageTimesRecorded,
} from '../src/focus/clock/time-claims'

describe('the copy', () => {
  it('refuses advice about when to work or sleep', () => {
    expect(timeCopyViolations('Find your best time to work.')).toEqual(['best time to work'])
    expect(timeCopyViolations('Evening scenes, dimmer light.')).toEqual([])
  })

  it('refuses a warning about late work', () => {
    expect(timeCopyViolations('Late again?')).toEqual(['late again'])
    expect(PROHIBITED_TIME_COPY).toContain('too late')
  })

  it('runs the same prohibited terms test', () => {
    expect(prohibitedTermsTest('You work best at night.')).toEqual(['you work best'])
  })
})

describe('what is never inferred or recorded', () => {
  it('never infers a routine or chronotype', () => {
    expect(infersRoutine()).toBe(false)
  })

  it('refuses a scene name that implies a benefit', () => {
    expect(sceneNameClaimsBenefit('Rain on a window')).toBe(false)
    expect(sceneNameClaimsBenefit('Sleep therapy rain')).toBe(true)
  })

  it('records only the session start and end', () => {
    expect(usageTimesRecorded()).toBe('session-start-and-end')
  })

  it('describes a window as a display setting', () => {
    expect(WINDOW_SETTING_LABEL).toBe('Time of day display setting')
  })
})
