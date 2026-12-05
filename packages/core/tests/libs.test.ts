/** @file packages/core/tests/libs.test.ts — reviewing a third-party component (MNT-007). */
import { describe, expect, it } from 'vitest'
import {
  LIB_REVIEW_CHECKLIST,
  PERMISSIVE_LICENSES,
  licenseAllowed,
  reviewComplete,
  reviewProblems,
  type LibReviewRecord,
} from '../src/maint/libs'

const complete: LibReviewRecord = {
  name: 'focus-trap',
  version: '7.5.0',
  license: 'MIT',
  verified: {
    license: 'read the LICENSE file at the tag',
    keyboard: 'tabbed through the dialog, escape closes it',
    names: 'read with VoiceOver',
    rtl: 'rendered with dir=rtl',
    maintained: 'releases in the last six months',
    fallback: 'our own dialog wrapper',
  },
  fallback: 'our own dialog wrapper, already used on two pages',
  reviewedAt: 1,
}

describe('licenseAllowed', () => {
  it('accepts the permissive list and refuses the rest', () => {
    for (const license of PERMISSIVE_LICENSES) expect(licenseAllowed(license)).toBe(true)
    expect(licenseAllowed('GPL-3.0')).toBe(false)
    expect(licenseAllowed('AGPL-3.0')).toBe(false)
    expect(licenseAllowed('')).toBe(false)
  })
})

describe('reviewProblems', () => {
  it('passes a complete review', () => {
    expect(reviewProblems(complete)).toEqual([])
    expect(reviewComplete(complete)).toBe(true)
  })

  it('names a copyleft licence', () => {
    expect(reviewProblems({ ...complete, license: 'GPL-3.0' })).toContain('license')
  })

  it('names each unverified required item', () => {
    const problems = reviewProblems({ ...complete, verified: { license: 'read it' } })
    expect(problems).toContain('keyboard')
    expect(problems).toContain('names')
    expect(problems).toContain('fallback')
  })

  it('needs a written fallback plan', () => {
    expect(reviewProblems({ ...complete, fallback: '   ' })).toContain('fallback')
  })

  it('does not require the optional bundle measurement', () => {
    expect(LIB_REVIEW_CHECKLIST.find((i) => i.id === 'bundle')?.required).toBe(false)
    expect(reviewProblems({ ...complete })).not.toContain('bundle')
  })
})
