/**
 * @file difficulty-audit-edges.test.ts
 * @description Empty-learner risk, the window-scaled retrieval floor, the short-series
 * spacing ratio and the interleaving run bound (spec 19.62: PLN-553 and the two audits).
 */

import { describe, expect, it } from 'vitest'
import {
  auditInterleaving,
  auditSpacing,
  emptyMeasuredBehavior,
  fluencyIllusionRisk,
} from '../src/difficulty-audit/index'
import type { MeasuredBehavior, SelfReportedBehavior } from '../src/difficulty-audit/index'

const noMinutes: SelfReportedBehavior = { windowDays: 7, minutesByTechnique: {} }

function measured(over: Partial<MeasuredBehavior>): MeasuredBehavior {
  return { ...emptyMeasuredBehavior, ...over }
}

describe('fluency illusion risk with nothing recorded', () => {
  it('scores an empty learner as low and says why', () => {
    const risk = fluencyIllusionRisk(noMinutes, emptyMeasuredBehavior)
    expect(risk.risk).toBe(0)
    expect(risk.label).toBe('low')
    expect(risk.drivers.join(' ')).toContain('Nothing recorded')
  })

  it('still scores a learner who reported minutes but measured no retrieval', () => {
    const risk = fluencyIllusionRisk(
      { windowDays: 7, minutesByTechnique: { rereading: 120 } },
      emptyMeasuredBehavior,
    )
    expect(risk.risk).toBeGreaterThan(0)
    expect(risk.label).not.toBe('low')
  })

  it('still scores a learner with telemetry but no self-report', () => {
    const risk = fluencyIllusionRisk(noMinutes, measured({ retrievalMinutes: 5 }))
    expect(risk.risk).toBeGreaterThan(0)
    expect(risk.drivers.join(' ')).toContain('telemetry only')
  })
})

describe('retrieval floor follows the window', () => {
  it('treats the same minutes as adequate in a short window and short in a long one', () => {
    const short = fluencyIllusionRisk(
      { windowDays: 3, minutesByTechnique: {} },
      measured({ retrievalMinutes: 26 }),
    )
    const long = fluencyIllusionRisk(
      { windowDays: 7, minutesByTechnique: {} },
      measured({ retrievalMinutes: 26 }),
    )
    expect(short.retrievalAdequacy).toBe(1)
    expect(long.retrievalAdequacy).toBeLessThan(0.5)
  })

  it('names the floor and the window in the driver', () => {
    const risk = fluencyIllusionRisk(
      { windowDays: 14, minutesByTechnique: { rereading: 60 } },
      measured({ retrievalMinutes: 0 }),
    )
    expect(risk.drivers.join(' ')).toContain('120 minute floor')
    expect(risk.drivers.join(' ')).toContain('14 day window')
  })
})

describe('spacing over a short series', () => {
  it('divides by the days reported, not the whole window', () => {
    const audit = auditSpacing(measured({ retrievalMinutesByDay: [10, 0, 10] }), 7)
    expect(audit.activeDayRatio).toBe(0.667)
    expect(audit.verdict).toBe('well_spaced')
  })

  it('keeps the full window when the series is full', () => {
    const audit = auditSpacing(measured({ retrievalMinutesByDay: [0, 10, 0, 10, 0, 10, 0] }), 7)
    expect(audit.activeDayRatio).toBe(0.429)
  })

  it('still reports no data when every day is empty', () => {
    const audit = auditSpacing(measured({ retrievalMinutesByDay: [0, 0, 0] }), 7)
    expect(audit.verdict).toBe('no_data')
    expect(audit.activeDayRatio).toBe(0)
  })
})

describe('interleaving run bound', () => {
  it('marks the run as an upper bound when there is data', () => {
    const audit = auditInterleaving(
      measured({ totalReviews: 20, consecutiveSameDeckReviews: 8, distinctDecks: 2 }),
    )
    expect(audit.runIsUpperBound).toBe(true)
    expect(audit.longestBlockRun).toBe(9)
  })

  it('marks the run as an upper bound when there is no data', () => {
    const audit = auditInterleaving(emptyMeasuredBehavior)
    expect(audit.runIsUpperBound).toBe(true)
    expect(audit.verdict).toBe('no_data')
  })
})
