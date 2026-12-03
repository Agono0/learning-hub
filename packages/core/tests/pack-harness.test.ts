/** Testing a pack before submission (spec 08 file 35, AMB-3305). */
import { describe, expect, it } from 'vitest'
import {
  HARNESS_CHECKS,
  THRESHOLD_SOURCE,
  failureLine,
  needsNetworkOrAccount,
  passGuaranteesAcceptance,
  reviewTrustsAttachment,
  runCheck,
  uploads,
} from '../src/audio/pack-rules/harness'

describe('the harness', () => {
  it('runs the five checks with review thresholds', () => {
    expect(HARNESS_CHECKS).toEqual(['loop-render', 'loudness', 'frame-budget', 'size', 'contrast'])
    expect(THRESHOLD_SOURCE).toBe('pack-rules/thresholds.ts')
  })

  it('prints a pass or fail per check with the asset and both numbers', () => {
    expect(runCheck('size', 'rain.ogg', 4, 25)).toEqual({
      check: 'size',
      asset: 'rain.ogg',
      measured: 4,
      threshold: 25,
      pass: true,
    })
    expect(failureLine(runCheck('size', 'rain.ogg', 30, 25))).toBe(
      'size: rain.ogg measured 30 against 25',
    )
    expect(failureLine(runCheck('size', 'rain.ogg', 4, 25))).toBeNull()
  })

  it('treats loudness as a floor and the rest as ceilings', () => {
    expect(runCheck('loudness', 'rain.ogg', -18, -20).pass).toBe(true)
    expect(runCheck('loudness', 'rain.ogg', -22, -20).pass).toBe(false)
  })
})

describe('what it never does', () => {
  it('needs no network or account and uploads nothing', () => {
    expect(needsNetworkOrAccount()).toBe(false)
    expect(uploads()).toBe(false)
  })

  it('is not trusted by review and does not guarantee acceptance', () => {
    expect(reviewTrustsAttachment()).toBe(false)
    expect(passGuaranteesAcceptance()).toBe(false)
  })
})
