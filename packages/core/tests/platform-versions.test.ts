import { describe, expect, it } from 'vitest'
import {
  VERSION_FLOORS,
  capabilityAvailable,
  endOfSupportBlocksData,
  noJsOutcome,
  unknownLinuxDistroOutcome,
  unsupportedBrowserOutcome,
  userAgentGatingAllowed,
  versionSupport,
} from '../src/platform-versions'

describe('version floors', () => {
  it('carries the proposed floors (PLAT-190..194)', () => {
    expect(VERSION_FLOORS).toEqual({
      androidApi: 29,
      iosMajor: 16,
      macosMajor: 13,
      windowsBuild: 19045,
      browserMajorsBack: 2,
    })
  })

  it('supports, warns one behind with a named date, and final-notices below the floor', () => {
    expect(versionSupport(29, 29, '2027-03-01')).toEqual({ kind: 'supported' })
    expect(versionSupport(30, 29, '2027-03-01')).toEqual({ kind: 'supported' })
    expect(versionSupport(28, 29, '2027-03-01')).toEqual({
      kind: 'warn-ends-soon',
      endDate: '2027-03-01',
    })
    expect(versionSupport(27, 29, '2027-03-01')).toEqual({ kind: 'below-floor-final-version' })
  })

  it('answers unknown, never supported, for a version it was never told', () => {
    // A missing version used to read as a pass: the row that called this with a version it did not
    // have reported `supported` for every device. Unknown is not a version that passed.
    expect(versionSupport(Number.NaN, 29, '2027-03-01')).toEqual({ kind: 'unknown' })
    expect(versionSupport(Number.POSITIVE_INFINITY, 29, '2027-03-01')).toEqual({ kind: 'unknown' })
    expect(versionSupport(29, Number.NaN, '2027-03-01')).toEqual({ kind: 'unknown' })
  })

  it('never blocks read and export at end of support (PLAT-190 rule 4)', () => {
    expect(endOfSupportBlocksData()).toBe(false)
  })
})

describe('capability-first degradation', () => {
  it('answers by capability, never user-agent gating (PLAT-190 rule 2, PLAT-194 rule 2)', () => {
    expect(capabilityAvailable(true)).toBe(true)
    expect(capabilityAvailable(false)).toBe(false)
    expect(userAgentGatingAllowed()).toBe(false)
  })

  it('names what breaks on unsupported browsers and explains no-JS (PLAT-194 rules 3 and 4)', () => {
    expect(unsupportedBrowserOutcome()).toBe('notice-with-download-links-core-reading')
    expect(noJsOutcome()).toBe('explanation-page')
  })

  it('warns and runs on unknown Linux distributions (PLAT-193 rule 3)', () => {
    expect(unknownLinuxDistroOutcome()).toBe('warn-and-run')
  })
})
