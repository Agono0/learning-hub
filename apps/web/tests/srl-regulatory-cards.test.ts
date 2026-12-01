/**
 * SRL regulatory card export (MTC-106): exactly two cards, the phases the spec names,
 * the documented multiplier, deterministic ids, and a multiplier that cannot leave
 * 1.0..1.75 even when the maturity index does not.
 */
import { describe, expect, it } from 'vitest'
import { CALIBRATED_SRL_CHALLENGES } from '@learning-hub/core'
import {
  buildSrlRegulatoryCards,
  srlRegulatoryCardId,
  srlStabilityMultiplier,
} from '@/lib/srl-regulatory-cards'

const challenge = Object.values(CALIBRATED_SRL_CHALLENGES)[0]!

describe('srlStabilityMultiplier', () => {
  it('is 1.0 + 0.75 * maturity inside the range', () => {
    expect(srlStabilityMultiplier(0)).toBe(1)
    expect(srlStabilityMultiplier(0.5)).toBe(1.375)
    expect(srlStabilityMultiplier(1)).toBe(1.75)
  })

  it('never leaves 1.0..1.75', () => {
    expect(srlStabilityMultiplier(2)).toBe(1.75)
    expect(srlStabilityMultiplier(-3)).toBe(1)
    expect(srlStabilityMultiplier(Number.NaN)).toBe(1)
    expect(srlStabilityMultiplier(Number.POSITIVE_INFINITY)).toBe(1)
  })
})

describe('buildSrlRegulatoryCards', () => {
  it('exports exactly two cards, one per phase', () => {
    const cards = buildSrlRegulatoryCards(challenge, 'Ship the thing', 0.5)
    expect(cards).toHaveLength(2)
    expect(cards.map((c) => c.zimmermanCyclePhase)).toEqual(['forethought', 'self_reflection'])
  })

  it('carries the same clamped multiplier on both cards', () => {
    const cards = buildSrlRegulatoryCards(challenge, 'Ship the thing', 4)
    expect(cards.map((c) => c.recommendedStabilityMultiplier)).toEqual([1.75, 1.75])
  })

  it('uses deterministic ids, so copying twice yields the same ids', () => {
    const first = buildSrlRegulatoryCards(challenge, 'goal', 0.2)
    const second = buildSrlRegulatoryCards(challenge, 'goal', 0.2)
    expect(first.map((c) => c.id)).toEqual(second.map((c) => c.id))
    expect(first[0]!.id).toBe(srlRegulatoryCardId(challenge.id, 'forethought'))
    expect(first[1]!.id).toBe(srlRegulatoryCardId(challenge.id, 'self_reflection'))
  })

  it('embeds the learner goal in the forethought card', () => {
    const cards = buildSrlRegulatoryCards(challenge, 'Finish chapter 4', 0.1)
    expect(cards[0]!.forethoughtPrompt).toContain('Finish chapter 4')
    expect(cards[1]!.forethoughtPrompt).not.toContain('Finish chapter 4')
  })
})
