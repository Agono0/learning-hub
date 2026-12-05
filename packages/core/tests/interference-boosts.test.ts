/**
 * The two interference boosts decide when a lookalike pair is worth the learner's attention: review
 * evidence that a card fails right after its lookalike adds EVIDENCE_BOOST to the severity, and a
 * pair the learner has confirmed adds CONFIRM_BOOST. Both are read from the exported constants, and
 * each is pinned on both sides of a band edge, so a change to either number shows up as a test
 * failure rather than as pairs quietly changing band.
 */
import { describe, expect, it } from 'vitest'
import { bandFor, CONFIRM_BOOST, EVIDENCE_BOOST } from '../src/interference/audit'
import { INF_DEFAULTS } from '../src/interference/cues'

describe('EVIDENCE_BOOST', () => {
  it('is what carries a pair just under the high band across it', () => {
    const justUnder = INF_DEFAULTS.highAt - EVIDENCE_BOOST / 2
    expect(bandFor(justUnder)).toBe('watch')
    expect(bandFor(justUnder + EVIDENCE_BOOST)).toBe('high')
  })

  it('does not cross the high band from a pair that is already watch-level by more than the boost', () => {
    const tooLow = INF_DEFAULTS.highAt - EVIDENCE_BOOST - 0.01
    expect(bandFor(tooLow + EVIDENCE_BOOST)).toBe('watch')
  })
})

describe('CONFIRM_BOOST', () => {
  it('is what carries a confirmed pair just under the high band across it', () => {
    const justUnder = INF_DEFAULTS.highAt - CONFIRM_BOOST / 2
    expect(bandFor(justUnder)).toBe('watch')
    expect(bandFor(justUnder + CONFIRM_BOOST)).toBe('high')
  })

  it('leaves a pair one hundredth short of the high band where it was', () => {
    const short = INF_DEFAULTS.highAt - CONFIRM_BOOST - 0.01
    expect(bandFor(short + CONFIRM_BOOST)).toBe('watch')
  })
})

describe('the band edges the boosts act on', () => {
  it('reads both edges from INF_DEFAULTS, with watch below high', () => {
    expect(INF_DEFAULTS.watchAt).toBeLessThan(INF_DEFAULTS.highAt)
    expect(bandFor(INF_DEFAULTS.highAt)).toBe('high')
    expect(bandFor(INF_DEFAULTS.watchAt)).toBe('watch')
    expect(bandFor(INF_DEFAULTS.watchAt - 0.01)).toBe('low')
  })
})
