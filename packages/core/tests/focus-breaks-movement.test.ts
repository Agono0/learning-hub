/** Movement prompts the user opted into (AMB-2502). */
import { describe, expect, it } from 'vitest'
import {
  MOVEMENT_PROMPTS,
  PROHIBITED_TERMS,
  accepts,
  enabledByDefault,
  infersNeed,
  nextPrompt,
  tracked,
} from '../src/focus/breaks/movement'

describe('AMB-2502 movement prompts', () => {
  it('is off by default', () => {
    expect(enabledByDefault()).toBe(false)
  })

  it('rotates from the fixed list without repeating', () => {
    expect(nextPrompt({ index: 3, previousIndex: 3 })).toBe(4)
    expect(nextPrompt({ index: MOVEMENT_PROMPTS, previousIndex: null })).toBe(0)
    expect(nextPrompt({ index: 0, previousIndex: 0 })).toBe(1)
  })

  it('refuses a prompt that names a health outcome', () => {
    const result = accepts({
      text: 'Stand up to burn more calories',
      seatedAlternative: 'Roll your shoulders.',
    })
    expect(result.accepted).toBe(false)
    expect(result.reason).toMatch(/calorie/i)
  })

  it('refuses a prompt with no seated alternative', () => {
    expect(accepts({ text: 'Stand up and stretch', seatedAlternative: '  ' }).accepted).toBe(false)
  })

  it('accepts a plain prompt with a seated alternative', () => {
    expect(
      accepts({
        text: 'Look across the room for a moment.',
        seatedAlternative: 'Look at something far away.',
      }),
    ).toEqual({
      accepted: true,
      reason: null,
    })
  })

  it('tracks nothing and infers nothing', () => {
    expect(tracked()).toBe(false)
    expect(infersNeed()).toBe(false)
    expect(PROHIBITED_TERMS).toContain('posture')
  })
})
