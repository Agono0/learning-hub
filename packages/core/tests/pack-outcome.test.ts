/** What the rules do not promise (spec 08 file 35, AMB-3306). */
import { describe, expect, it } from 'vitest'
import {
  MEASUREMENT_PHRASE,
  PROHIBITED_LISTING_CLAIMS,
  PUBLISHER_HELP_INTRO,
  benefitClaim,
  listingClaimViolations,
  qualityField,
  reviewOutcomeTemplate,
} from '../src/audio/pack-rules/outcome'

describe('the outcome', () => {
  it('says what passed and nothing about quality', () => {
    expect(reviewOutcomeTemplate(['size', 'contrast'])).toEqual({
      passed: ['size', 'contrast'],
      quality: null,
    })
    expect(qualityField()).toBeNull()
  })

  it('reports measurements as measured on the reference device', () => {
    expect(MEASUREMENT_PHRASE).toBe('measured on the reference device')
  })
})

describe('the claims', () => {
  it('refuses optimisation and all-device promises', () => {
    expect(listingClaimViolations('A calm scene.')).toEqual([])
    expect(listingClaimViolations('Optimised and guaranteed smooth.')).toEqual([
      'optimised',
      'guaranteed smooth',
    ])
    expect(PROHIBITED_LISTING_CLAIMS).toContain('tested on all devices')
  })

  it('refuses a health or sleep benefit in a description', () => {
    expect(benefitClaim('Rain over a dark window.')).toBe(false)
    expect(benefitClaim('Helps you sleep.')).toBe(true)
  })

  it('calls the rules form checks in the publisher help', () => {
    expect(PUBLISHER_HELP_INTRO).toMatch(/form checks/)
    expect(PUBLISHER_HELP_INTRO).toMatch(/not whether it is good/)
  })
})
