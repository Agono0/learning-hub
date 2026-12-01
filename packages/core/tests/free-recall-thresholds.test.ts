/**
 * The free-recall boundaries, pinned to the constants they are enforced by rather than to copies of
 * their numbers: MIN_UNIT_WORDS decides what counts as a sentence worth scoring, RECALLED_AT and
 * PARTIAL_AT decide the status a unit gets, INTRUSION_BELOW decides when a recall sentence counts as
 * something the passage never said. A product change to any of the four keeps these tests honest.
 */
import { describe, expect, it } from 'vitest'
import {
  INTRUSION_BELOW,
  MIN_UNIT_WORDS,
  PARTIAL_AT,
  RECALLED_AT,
  scoreRecall,
  splitIdeaUnits,
} from '../src/free-recall'

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${'abcdefghij'[i]}`)

describe('MIN_UNIT_WORDS', () => {
  it('drops a sentence one content word short and keeps one that meets it', () => {
    const short = `${words(MIN_UNIT_WORDS - 1).join(' ')}.`
    const exact = `${words(MIN_UNIT_WORDS).join(' ')}.`
    const over = `${words(MIN_UNIT_WORDS + 1).join(' ')}.`
    expect(splitIdeaUnits(short)).toHaveLength(0)
    expect(splitIdeaUnits(exact)).toHaveLength(1)
    expect(splitIdeaUnits(over)).toHaveLength(1)
  })
})

describe('RECALLED_AT and PARTIAL_AT', () => {
  const passage = 'Alpha beta gamma delta epsilon. Zeta eta theta iota kappa.'
  const unit = splitIdeaUnits(passage)[0]!
  const terms = unit.terms
  const statusAt = (k: number) => scoreRecall([unit], terms.slice(0, k).join(' ')).units[0]!

  it('turns recalled at the first coverage that reaches RECALLED_AT, not before', () => {
    const statuses = terms.map((_, i) => statusAt(i + 1))
    const first = statuses.findIndex((s) => s.status === 'recalled')
    expect(first).toBeGreaterThan(0)
    expect(statuses[first]!.coverage).toBeGreaterThanOrEqual(RECALLED_AT)
    expect(statuses[first - 1]!.coverage).toBeLessThan(RECALLED_AT)
  })

  it('turns partial at the first coverage that reaches PARTIAL_AT, not before', () => {
    const statuses = terms.map((_, i) => statusAt(i + 1))
    const first = statuses.findIndex((s) => s.status === 'partial')
    expect(first).toBeGreaterThan(0)
    expect(statuses[first]!.coverage).toBeGreaterThanOrEqual(PARTIAL_AT)
    expect(statuses[first - 1]!.coverage).toBeLessThan(PARTIAL_AT)
    expect(statuses[first - 1]!.status).toBe('missed')
  })

  it('keeps PARTIAL_AT below RECALLED_AT, so the three statuses stay distinct', () => {
    expect(PARTIAL_AT).toBeLessThan(RECALLED_AT)
    expect(statusAt(terms.length).status).toBe('recalled')
    expect(statusAt(0).status).toBe('missed')
  })
})

describe('INTRUSION_BELOW', () => {
  const passage = 'Alpha beta gamma delta epsilon. Zeta eta theta iota kappa.'
  const units = splitIdeaUnits(passage)

  it('flags a recall sentence that shares nothing with the passage', () => {
    const report = scoreRecall(units, 'zulu yankee xray')
    expect(report.intrusions).toHaveLength(1)
    expect(report.intrusions[0]!.bestOverlap).toBeLessThan(INTRUSION_BELOW)
  })

  it('does not flag a two-word sentence, which the minimum length rule excludes', () => {
    expect(scoreRecall(units, 'zulu yankee').intrusions).toHaveLength(0)
  })

  it('does not flag a sentence sitting exactly at INTRUSION_BELOW, and does one word below it', () => {
    // Five words, one of them from the passage: the overlap sits on the threshold, so not an intrusion.
    expect(scoreRecall(units, 'alpha zulu yankee xray whiskey').intrusions).toHaveLength(0)
    // Five words, none from the passage: below the threshold, so it is one.
    const below = scoreRecall(units, 'zulu yankee xray whiskey victor')
    expect(below.intrusions).toHaveLength(1)
    expect(below.intrusions[0]!.bestOverlap).toBeLessThan(INTRUSION_BELOW)
  })
})
