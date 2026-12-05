import { describe, expect, it } from 'vitest'
import {
  INTRUSION_BELOW,
  MIN_UNIT_WORDS,
  PARTIAL_AT,
  RECALLED_AT,
  scoreRecall,
  splitIdeaUnits,
} from '../src/free-recall/index'

// Units come from the module's own splitter, so their terms are normalized the same way scoring
// normalizes the recall text.
const unitFrom = (passage: string) => splitIdeaUnits(passage)[0]!
const recallOf = (terms: string[], n: number) => terms.slice(0, n).join(' ')

// Unit lengths are chosen so each constant lands on a whole number of hits.
const five = unitFrom(
  'Photosynthesis chloroplast thylakoid stroma rubisco granum lumen ferredoxin plastoquinone chemiosmosis.',
)
const ten = unitFrom(
  'Photosynthesis chloroplast thylakoid stroma rubisco granum lumen ferredoxin photolysis dehydrogenase.',
)

describe('42.1 free recall: unit status boundaries sit exactly on their constants', () => {
  it('calls a unit recalled at exactly RECALLED_AT coverage', () => {
    const hits = Math.round(RECALLED_AT * five.terms.length)
    const report = scoreRecall([five], recallOf(five.terms, hits))

    expect(report.units[0]!.coverage).toBe(RECALLED_AT)
    expect(report.units[0]!.status).toBe('recalled')
  })

  it('drops to partial one hit below RECALLED_AT', () => {
    const hits = Math.round(RECALLED_AT * five.terms.length) - 1
    const report = scoreRecall([five], recallOf(five.terms, hits))

    expect(report.units[0]!.coverage).toBeLessThan(RECALLED_AT)
    expect(report.units[0]!.status).toBe('partial')
  })

  it('calls a unit partial at exactly PARTIAL_AT coverage', () => {
    const hits = Math.round(PARTIAL_AT * ten.terms.length)
    const report = scoreRecall([ten], recallOf(ten.terms, hits))

    expect(ten.terms.length).toBe(10)
    expect(report.units[0]!.coverage).toBe(PARTIAL_AT)
    expect(report.units[0]!.status).toBe('partial')
  })

  it('calls a unit missed one hit below PARTIAL_AT', () => {
    const hits = Math.round(PARTIAL_AT * ten.terms.length) - 1
    const report = scoreRecall([ten], recallOf(ten.terms, hits))

    expect(report.units[0]!.coverage).toBeLessThan(PARTIAL_AT)
    expect(report.units[0]!.status).toBe('missed')
  })
})

describe('42.1 free recall: the intrusion boundary and the unit length floor', () => {
  it('flags a sentence that overlaps no unit below INTRUSION_BELOW', () => {
    const report = scoreRecall([five], 'volleyball tennis cricket')

    expect(report.intrusions.length).toBe(1)
    expect(report.intrusions[0]!.bestOverlap).toBeLessThan(INTRUSION_BELOW)
  })

  it('does not flag a sentence whose overlap reaches INTRUSION_BELOW', () => {
    const report = scoreRecall([five], `${five.terms[0]} volleyball tennis`)

    expect(report.intrusions.length).toBe(0)
  })

  it('keeps a sentence with exactly MIN_UNIT_WORDS content words and drops a shorter one', () => {
    const kept = splitIdeaUnits('Alpha beta gamma delta.')
    const dropped = splitIdeaUnits('Alpha beta gamma.')

    expect(kept.length).toBe(1)
    expect(kept[0]!.terms.length).toBeGreaterThanOrEqual(MIN_UNIT_WORDS)
    expect(dropped.length).toBe(0)
  })
})
