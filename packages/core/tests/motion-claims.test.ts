/** What the app claims about calm (spec 08 file 28, AMB-2806). */
import { describe, expect, it } from 'vitest'
import {
  GALLERY_STATEMENT,
  PROHIBITED_CLAIM_TERMS,
  STATEMENT_PLACEMENT,
  benefitLabelAllowed,
  claimViolations,
  reviewSceneDescription,
} from '../src/motion/claims'

describe('prohibited claims', () => {
  it('finds effect claims whatever the case', () => {
    expect(claimViolations('This scene Reduces Stress after work')).toEqual(['reduces stress'])
    expect(claimViolations('Rain on a window')).toEqual([])
  })

  it('refuses clinical language', () => {
    expect(claimViolations('a therapeutic soundscape')).toEqual(['therapeutic'])
    expect(claimViolations('clinically proven to help')).toEqual(['clinically proven'])
  })

  it('keeps the list of refused terms long enough to cover the usual claims', () => {
    expect(PROHIBITED_CLAIM_TERMS.length).toBeGreaterThanOrEqual(12)
  })
})

describe('scene descriptions', () => {
  it('accepts a description of the screen', () => {
    const review = reviewSceneDescription(
      'Soft rain over a dark window. One lamp fades in and out.',
    )
    expect(review).toEqual({ ok: true, sentence: null })
  })

  it('names the sentence that carried a claim', () => {
    const review = reviewSceneDescription(
      'Soft rain over a dark window. It improves focus in minutes.',
    )
    expect(review.ok).toBe(false)
    expect(review.sentence).toBe('It improves focus in minutes.')
  })

  it('reads sentence by sentence, so a clean description is not failed by a neighbour', () => {
    const review = reviewSceneDescription('A slow tide. Nothing else moves. It aids sleep.')
    expect(review.sentence).toBe('It aids sleep.')
  })
})

describe('the statement', () => {
  it('claims nothing about the person and appears once in the gallery header', () => {
    expect(GALLERY_STATEMENT).toBe(
      'Scenes change what you see and hear. They do not claim an effect on you.',
    )
    expect(STATEMENT_PLACEMENT).toBe('gallery-header')
    expect(claimViolations(GALLERY_STATEMENT)).toEqual([])
  })

  it('never labels a scene with a benefit', () => {
    expect(benefitLabelAllowed()).toBe(false)
  })
})
