import { describe, expect, it } from 'vitest'
import { computeLexicalCoverage, isEligibleForSrsPromotion, tokenizeText } from '../src/exposure'

describe('Ambient Exposure Ledger (Krashen i+1 & Spaced Encounters)', () => {
  it('tokenizes text into normalized unique word stems filtering punctuation and short tokens', () => {
    const text = 'Neuroplasticity allows the synaptic connections in our brain to adapt!'
    const tokens = tokenizeText(text)
    expect(tokens).toContain('neuroplasticity')
    expect(tokens).toContain('synaptic')
    expect(tokens).toContain('connections')
    expect(tokens).toContain('brain')
    expect(tokens).toContain('adapt')
    // Stop words or short tokens < 3 chars filtered
    expect(tokens).not.toContain('to')
    expect(tokens).not.toContain('in')
  })

  it('computes lexical coverage percentage and classifies into Krashen i+1 bands', () => {
    // 100 running tokens: 96 known, 4 unknown -> 96% coverage
    const tokens = Array.from({ length: 96 }, (_, i) => `word${i}`).concat([
      'novel1',
      'novel2',
      'novel3',
      'novel4',
    ])
    const known = new Set(Array.from({ length: 96 }, (_, i) => `word${i}`))

    const coverage = computeLexicalCoverage(tokens, known)
    expect(coverage.coveragePercent).toBe(96)
    expect(coverage.zone).toBe('optimal') // 95-98% Krashen band
  })

  it('classifies low coverage (<95%) as frustration zone', () => {
    // A zone needs at least 100 running tokens (EXL-002 rule 8), so this case
    // is a hundred tokens rather than the five it used to be: five tokens is
    // now `too_short`, which is the point of the rule.
    const tokens = Array.from({ length: 80 }, (_, i) => `word${i}`).concat(
      Array.from({ length: 20 }, (_, i) => `novel${i}`),
    )
    const known = new Set(Array.from({ length: 80 }, (_, i) => `word${i}`)) // 80% known
    const coverage = computeLexicalCoverage(tokens, known)
    expect(coverage.coveragePercent).toBe(80)
    expect(coverage.zone).toBe('frustration')
  })

  it('evaluates SRS promotion threshold (>= 5 encounters across >= 3 distinct days)', () => {
    // Case 1: 5 encounters on same day -> false
    const sameDay = [
      { createdAt: '2026-11-01T10:00:00Z' },
      { createdAt: '2026-11-01T11:00:00Z' },
      { createdAt: '2026-11-01T12:00:00Z' },
      { createdAt: '2026-11-01T14:00:00Z' },
      { createdAt: '2026-11-01T16:00:00Z' },
    ]
    expect(isEligibleForSrsPromotion(sameDay)).toBe(false)

    // Case 2: 5 encounters across 3 distinct days -> true
    const spaced = [
      { createdAt: '2026-11-01T10:00:00Z' },
      { createdAt: '2026-11-01T14:00:00Z' },
      { createdAt: '2026-11-03T09:00:00Z' },
      { createdAt: '2026-11-05T18:00:00Z' },
      { createdAt: '2026-11-05T20:00:00Z' },
    ]
    expect(isEligibleForSrsPromotion(spaced)).toBe(true)

    // Case 3: only 4 encounters -> false
    expect(isEligibleForSrsPromotion(spaced.slice(0, 4))).toBe(false)
  })
})

describe('exposure promotion helpers', async () => {
  const m = await import('../src/exposure')
  it('normalizes tokens by case and surrounding punctuation only', () => {
    expect(m.normalizeExposureToken('  “Synapse,” ')).toBe('synapse')
    expect(m.normalizeExposureToken("don't")).toBe("don't")
    expect(m.normalizeExposureToken('...')).toBe('')
  })
  it('applies the encounter/day threshold to aggregates', () => {
    expect(m.meetsPromotionThreshold(5, 3)).toBe(true)
    expect(m.meetsPromotionThreshold(4, 3)).toBe(false)
    expect(m.meetsPromotionThreshold(9, 2)).toBe(false)
    expect(m.meetsPromotionThreshold(2, 2, 2, 2)).toBe(true)
  })
  it('does not throw on invalid timestamps', () => {
    const bad = Array.from({ length: 5 }, () => ({ createdAt: 'not-a-date' }))
    expect(m.isEligibleForSrsPromotion(bad)).toBe(false)
  })
})
