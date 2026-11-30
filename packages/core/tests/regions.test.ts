/**
 * Data residency (PRM-220, PRM-221): three regions with a default, a region fixed at creation, an
 * allowlist that narrows the choice and blocks creation when empty, an unavailable region refused
 * rather than swapped, no move path, and a legacy workspace assigned the default and recorded.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REGION,
  REGIONS,
  REGION_CODES,
  availableRegions,
  choosableRegions,
  isRegionCode,
  itemRegion,
  legacyAssignment,
  movePathExists,
  pickerVisible,
  pinRegion,
  regionForRecord,
} from '../src/regions'

describe('the regions', () => {
  it('has three, with a default among them', () => {
    expect(REGION_CODES).toEqual(['eu', 'us', 'mena'])
    expect(REGIONS).toHaveLength(3)
    expect(REGION_CODES).toContain(DEFAULT_REGION)
    expect(isRegionCode('mena')).toBe(true)
    expect(isRegionCode('asia')).toBe(false)
  })

  it('shows the picker when there is more than one to pick', () => {
    expect(availableRegions().length).toBeGreaterThan(1)
    expect(pickerVisible()).toBe(true)
  })
})

describe('pinning', () => {
  it('takes a requested region and records it', () => {
    expect(pinRegion({ requested: 'eu' })).toEqual({ ok: true, region: 'eu', recorded: true })
  })

  it('falls back to the default when nobody chose', () => {
    expect(pinRegion({ requested: null })).toEqual({
      ok: true,
      region: DEFAULT_REGION,
      recorded: true,
    })
  })

  it('refuses a region outside the allowlist', () => {
    expect(pinRegion({ requested: 'eu', allowlist: ['us', 'mena'] })).toEqual({
      ok: false,
      error: 'region_not_allowed',
    })
  })

  it('blocks creation when the allowlist does not include the default', () => {
    expect(pinRegion({ requested: null, allowlist: ['eu'] })).toEqual({
      ok: false,
      error: 'region_not_allowed',
    })
  })

  it('refuses a region that is not one of the three', () => {
    expect(pinRegion({ requested: 'asia' })).toEqual({ ok: false, error: 'region_unavailable' })
  })

  it('marks what may be picked without hiding the rest', () => {
    const rows = choosableRegions(['eu'])
    expect(rows).toHaveLength(3)
    expect(rows.find((r) => r.code === 'eu')?.allowed).toBe(true)
    expect(rows.find((r) => r.code === 'us')?.allowed).toBe(false)
  })
})

describe('what cannot change', () => {
  it('says there is no move path', () => {
    expect(movePathExists()).toBe(false)
  })

  it('assigns the default to a workspace from before regions, and records it', () => {
    expect(legacyAssignment(null)).toEqual({ region: DEFAULT_REGION, assigned: true })
    expect(legacyAssignment('mena')).toEqual({ region: 'mena', assigned: false })
  })

  it('gives an item its workspace region', () => {
    expect(itemRegion('eu')).toBe('eu')
    expect(itemRegion('nowhere')).toBe(DEFAULT_REGION)
  })

  it('carries the region into the export and the audit row', () => {
    expect(regionForRecord('mena')).toEqual({ region: 'mena', labelKey: 'residency.region.mena' })
  })
})
