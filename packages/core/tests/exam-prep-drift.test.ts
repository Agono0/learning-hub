/**
 * PLN-125 — drift is measured on the inputs that matter, a lost day or a five-point recall change
 * marks a plan stale, and an orphaned plan is never offered for regeneration.
 */
import { describe, expect, it } from 'vitest'
import {
  detectDrift,
  DRIFT_RECALL_THRESHOLD,
  driftOffer,
  PLAN_VERSIONS_KEPT,
  type PlanInputs,
} from '../src/exam-prep/drift'

const before: PlanInputs = { seenCards: 120, meanExamRecall: 0.8, daysLeft: 14, perDay: 30 }

describe('detectDrift', () => {
  it('is not stale when nothing moved', () => {
    const drift = detectDrift(before, { ...before })
    expect(drift.stale).toBe(false)
    expect(drift.changes).toEqual([])
    expect(drift.staleBecause).toEqual([])
  })

  it('is stale when a day is lost, and says which input moved', () => {
    const drift = detectDrift(before, { ...before, daysLeft: 13 })
    expect(drift.stale).toBe(true)
    expect(drift.staleBecause).toEqual(['daysLeft'])
    expect(drift.changes).toEqual([{ field: 'daysLeft', before: 14, after: 13 }])
  })

  it('marks a five-point recall change stale in either direction', () => {
    expect(DRIFT_RECALL_THRESHOLD).toBe(0.05)
    const down = detectDrift(before, { ...before, meanExamRecall: 0.75 })
    expect(down.stale).toBe(true)
    expect(down.staleBecause).toEqual(['meanExamRecall'])
    const up = detectDrift(before, { ...before, meanExamRecall: 0.85 })
    expect(up.stale).toBe(true)
  })

  it('does not mark a change smaller than the threshold, but still reports it', () => {
    const drift = detectDrift(before, { ...before, meanExamRecall: 0.82, seenCards: 130 })
    expect(drift.stale).toBe(false)
    expect(drift.changes.map((c) => c.field)).toEqual(['meanExamRecall', 'seenCards'])
  })
})

describe('driftOffer', () => {
  it('states the numbers before and after', () => {
    const offer = driftOffer(before, { ...before, seenCards: 140, meanExamRecall: 0.72 })
    expect(offer.seenCards).toEqual({ before: 120, after: 140 })
    expect(offer.meanExamRecall).toEqual({ before: 0.8, after: 0.72 })
    expect(offer.offerRegenerate).toBe(true)
  })

  it('never offers regeneration for an orphaned plan', () => {
    expect(driftOffer(before, before, { orphaned: true }).offerRegenerate).toBe(false)
  })

  it('keeps three versions', () => {
    expect(PLAN_VERSIONS_KEPT).toBe(3)
  })
})
