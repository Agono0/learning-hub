import { describe, expect, it } from 'vitest'
import {
  deriveSrlSession,
  srlEvaluateInputSchema,
  srlEvaluateToUnitScores,
  srlSessionInputSchema,
  srlTrend,
} from '../src/srl'

const base = {
  forethoughtScore: 0.82,
  volitionalScore: 0.9,
  attributionScore: 0.7,
  selfEvaluationScore: 0.9,
  accurateAttribution: true,
}

describe('srlSessionInputSchema', () => {
  it('accepts a full cycle and a challenge id', () => {
    expect(srlSessionInputSchema.safeParse({ ...base, challengeId: 'exam-panic_1' }).success).toBe(
      true,
    )
  })
  it('rejects scores outside 0..1, non-finite scores and odd challenge ids', () => {
    expect(srlSessionInputSchema.safeParse({ ...base, forethoughtScore: 1.2 }).success).toBe(false)
    expect(srlSessionInputSchema.safeParse({ ...base, volitionalScore: -0.1 }).success).toBe(false)
    expect(srlSessionInputSchema.safeParse({ ...base, attributionScore: Number.NaN }).success).toBe(
      false,
    )
    expect(srlSessionInputSchema.safeParse({ ...base, challengeId: 'a b' }).success).toBe(false)
    expect(srlSessionInputSchema.safeParse({ ...base, challengeId: '' }).success).toBe(false)
  })
  it('does not accept an index, tier or goal value from the client', () => {
    const parsed = srlSessionInputSchema.parse({
      ...base,
      maturityIndex: 1,
      tier: 'autonomous_master',
      goalAttainment: 2,
    })
    expect(parsed).not.toHaveProperty('maturityIndex')
    expect(parsed).not.toHaveProperty('tier')
    expect(parsed).not.toHaveProperty('goalAttainment')
  })
})

describe('deriveSrlSession', () => {
  it('derives index, tier and goal attainment from the engine', () => {
    // 0.35*0.82 + 0.35*0.9 + 0.3*0.7 = 0.812 -> 0.81 (engine rounds to 2 places)
    expect(deriveSrlSession(base)).toEqual({
      maturityIndex: 0.81,
      tier: 'strategic_regulator',
      goalAttainment: 2,
    })
  })
  it('reads a struggling cycle with a defensive attribution as -2', () => {
    const d = deriveSrlSession({
      forethoughtScore: 0.1,
      volitionalScore: 0.2,
      attributionScore: 0.1,
      selfEvaluationScore: 0.3,
      accurateAttribution: false,
    })
    expect(d.tier).toBe('naive_regulator')
    expect(d.goalAttainment).toBe(-2)
  })
})

describe('srlEvaluateToUnitScores', () => {
  it('maps 0..10 to 0..1 and clamps', () => {
    const input = srlEvaluateInputSchema.parse({
      forethoughtScore: 5,
      performanceScore: 10,
      reflectionScore: 7.5,
    })
    expect(srlEvaluateToUnitScores(input)).toEqual({
      forethoughtScore: 0.5,
      volitionalScore: 1,
      attributionScore: 0.75,
    })
  })
})

describe('srlTrend', () => {
  it('is not a trend with fewer than two sessions', () => {
    expect(srlTrend([]).direction).toBe('insufficient_data')
    expect(srlTrend([0.6])).toMatchObject({
      direction: 'insufficient_data',
      change: null,
      latest: 0.6,
    })
  })
  it('reads improving, declining and steady against the epsilon', () => {
    expect(srlTrend([0.4, 0.5, 0.62])).toMatchObject({ direction: 'improving', change: 0.22 })
    expect(srlTrend([0.8, 0.7, 0.6])).toMatchObject({ direction: 'declining', change: -0.2 })
    expect(srlTrend([0.6, 0.9, 0.63])).toMatchObject({ direction: 'steady', change: 0.03 })
  })
})
