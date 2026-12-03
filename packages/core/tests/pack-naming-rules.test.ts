/** Content rules for pack names and text (spec 08 file 35, AMB-3303). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_MARKS,
  PROHIBITED_NAME_TERMS,
  nameFailures,
  prohibitedTerms,
  reviewRefusal,
  textCarriesSessionState,
  undeclaredText,
} from '../src/audio/pack-rules/naming-rules'

describe('names', () => {
  it('accepts a plain description and refuses benefits and superlatives', () => {
    expect(nameFailures('Rain on a window')).toEqual([])
    expect(nameFailures('The Ultimate Sleep Therapy')).toEqual(['ultimate', 'sleep', 'therapy'])
    expect(PROHIBITED_NAME_TERMS).toContain('best')
  })

  it('names the conflict when a pack impersonates something', () => {
    expect(reviewRefusal({ name: 'Rain', impersonates: 'Calm' })).toBe(
      'Pack name conflicts with Calm.',
    )
    expect(reviewRefusal({ name: 'Sleep rain' })).toMatch(/prohibited terms: sleep/)
    expect(reviewRefusal({ name: 'Rain on a window' })).toBeNull()
  })

  it('refuses logos and brand marks', () => {
    expect(PROHIBITED_MARKS).toContain('logo')
  })
})

describe('text inside a scene', () => {
  it('must be declared with its language', () => {
    const found = [
      { text: 'Focus', language: 'en' },
      { text: 'تركيز', language: 'ar' },
    ]
    expect(undeclaredText([{ text: 'Focus', language: 'en' }], found)).toEqual([
      { text: 'تركيز', language: 'ar' },
    ])
    expect(undeclaredText(found, found)).toEqual([])
  })

  it('is never the only carrier of session state', () => {
    expect(textCarriesSessionState()).toBe(false)
  })

  it('runs the shared prohibited terms list', () => {
    expect(prohibitedTerms('best focus boost')).toEqual(['best', 'focus boost'])
  })
})
