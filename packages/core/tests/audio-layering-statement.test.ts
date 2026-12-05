/** What layering does not promise (AMB-206). */
import { describe, expect, it } from 'vitest'
import {
  LAYERING_STATEMENT,
  PROHIBITED_CLAIMS,
  describesSoundOnly,
  reviewDescription,
} from '../src/audio/layering/layering-statement'

describe('AMB-206 layering statement', () => {
  it('claims no masking and no benefit', () => {
    expect(PROHIBITED_CLAIMS).toContain('masks')
    expect(reviewDescription('Rain that masks the office.').accepted).toBe(false)
    expect(reviewDescription('A sound that improves concentration.').accepted).toBe(false)
  })

  it('names the sentence that fails review', () => {
    const result = reviewDescription('Soft rain. It blocks noise from the street.')
    expect(result.accepted).toBe(false)
    expect(result.sentence).toContain('blocks noise')
  })

  it('accepts a description that describes the sound', () => {
    expect(reviewDescription('Steady rain on a window, with a low hum underneath.').accepted).toBe(
      true,
    )
    expect(describesSoundOnly('Steady rain on a window.')).toBe(true)
  })

  it('says the app cannot hear the room', () => {
    expect(LAYERING_STATEMENT).toMatch(/cannot hear your room/i)
    expect(LAYERING_STATEMENT).toMatch(/does not adapt/i)
  })
})
