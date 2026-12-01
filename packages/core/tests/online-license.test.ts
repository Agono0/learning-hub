/**
 * Provenance and license (spec 07.03 MKT-206): a required license, a compatibility matrix for
 * remixes, credit on every surface and a license change that only applies forward.
 */
import { describe, expect, it } from 'vitest'
import {
  creditLine,
  creditLineWithOrigin,
  LICENSE_LABEL_KEY,
  LICENSES,
  licenseChange,
  offerLocalDuplicate,
  provenanceProblem,
  type Origin,
} from '../src/online/license'

const origin: Origin = {
  itemId: 'item-1',
  version: 3,
  license: 'CC-BY-4.0',
  authorKey: 'key-a',
  authorName: 'Ahmed',
}

describe('the license field (MKT-206 rules 1, 2)', () => {
  it('offers four licenses, each with a label key', () => {
    expect(LICENSES).toHaveLength(4)
    for (const license of LICENSES) {
      expect(LICENSE_LABEL_KEY[license]).toMatch(/^marketplace\.license\./)
    }
  })

  it('requires a known license', () => {
    expect(provenanceProblem({ license: '' as never })).toBe('license_required')
    expect(provenanceProblem({ license: 'WTFPL' as never })).toBe('unknown_license')
    expect(provenanceProblem({ license: 'CC0' })).toBeNull()
  })

  it('lets a remix keep or loosen the origin license but never restrict it', () => {
    expect(provenanceProblem({ license: 'CC-BY-4.0', derivedFrom: origin })).toBeNull()
    expect(provenanceProblem({ license: 'CC0', derivedFrom: origin })).toBeNull()
    expect(provenanceProblem({ license: 'CC-BY-SA-4.0', derivedFrom: origin })).toBe(
      'more_restrictive',
    )
    expect(provenanceProblem({ license: 'ARR', derivedFrom: origin })).toBe('more_restrictive')
  })

  it('refuses to remix an all rights reserved item at all', () => {
    expect(provenanceProblem({ license: 'CC0', derivedFrom: { ...origin, license: 'ARR' } })).toBe(
      'origin_not_remixable',
    )
  })
})

describe('an all rights item (MKT-206 rule 3)', () => {
  it('offers a local duplicate that never publishes instead', () => {
    expect(offerLocalDuplicate('ARR')).toBe(true)
    expect(offerLocalDuplicate('CC0')).toBe(false)
  })
})

describe('credit (MKT-206 rules 4, 5)', () => {
  it('names the author, the license and the version in one line', () => {
    expect(creditLine(origin)).toBe('Ahmed · CC-BY-4.0 · v3')
    expect(creditLine({ ...origin, authorName: undefined })).toBe('key-a · CC-BY-4.0 · v3')
  })

  it('says the origin is unavailable rather than dropping the credit', () => {
    expect(creditLineWithOrigin({ license: 'CC0', derivedFrom: origin }, true)).toBe(
      'Ahmed · CC-BY-4.0 · v3',
    )
    expect(creditLineWithOrigin({ license: 'CC0', derivedFrom: origin }, false)).toContain(
      'origin unavailable',
    )
    expect(creditLineWithOrigin({ license: 'CC0' }, true)).toBeNull()
  })
})

describe('a license change (MKT-206 rule 6)', () => {
  it('records the change against the next version only', () => {
    expect(licenseChange('item-1', 'CC0', 'CC-BY-4.0', 4, 1_700_000_000_000)).toEqual({
      itemId: 'item-1',
      from: 'CC0',
      to: 'CC-BY-4.0',
      version: 4,
      at: 1_700_000_000_000,
    })
  })

  it('records nothing when the license did not change', () => {
    expect(licenseChange('item-1', 'CC0', 'CC0', 4, 1)).toBeNull()
  })
})
