/**
 * @file packages/core/tests/spec-48-ii-acceptance.test.ts
 * @description Acceptance checks written from the entries IMI-101 and IMI-102
 * in 48-practice-design-and-feedback/03-implementation-intentions.md, recorded in docs/spec-inventory.md.
 * Each test pins one number or behaviour the entry states, so the spec boxes
 * are ticked against code that ran, not against the baseline text.
 */

import { describe, expect, it } from 'vitest'
import {
  evaluatePlanQuality,
  projectAutomaticity,
  type AdherenceDay,
  type IfThenPlan,
} from '../src/implementation-intentions/ii-engine'

function plan(overrides: Partial<IfThenPlan> = {}): IfThenPlan {
  return {
    id: 'plan-spec-48',
    goal: 'Practise recall daily',
    trigger: 'after I close my laptop at 6 pm every evening',
    triggerKind: 'event',
    action: 'open the textbook and solve three problems',
    obstacle: 'phone notifications',
    obstacleResponse: 'put the phone in a drawer',
    ...overrides,
  }
}

/** n consecutive calendar dates, all performed unless `performed` says otherwise. */
function days(n: number, performed: (i: number) => boolean = () => true): AdherenceDay[] {
  const start = Date.UTC(2026, 0, 1)
  return Array.from({ length: n }, (_, i) => ({
    date: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    performed: performed(i),
  }))
}

describe('IMI-101 acceptance: plan quality', () => {
  it('scores the entry example, a full obstacle plan with an event trigger, at 93', () => {
    const result = evaluatePlanQuality(plan())
    expect(result.triggerSpecificity).toBe(100)
    expect(result.actionOperationality).toBe(90)
    expect(result.cueReliability).toBe(85)
    expect(result.obstacleCoverage).toBe(90)
    expect(result.qualityIndex).toBe(93)
  })

  it('gives coverage 15 to an obstacle response that has no obstacle', () => {
    const result = evaluatePlanQuality(plan({ obstacle: undefined, obstacleResponse: 'breathe' }))
    expect(result.obstacleCoverage).toBe(15)
  })
})

describe('IMI-102 acceptance: automaticity projection', () => {
  it('gives strength 74.4 for 30 performed days at factor 1 and 36.5 at factor 3', () => {
    const record = days(30)
    expect(projectAutomaticity(record, 1).currentStrength).toBe(74.4)
    expect(projectAutomaticity(record, 3).currentStrength).toBe(36.5)
  })

  it('projects a longer path for ten logged days with none performed than for no data', () => {
    const missed = projectAutomaticity(days(10, () => false))
    const empty = projectAutomaticity([])
    expect(empty.daysToAutomaticity).toBe(132)
    expect(missed.daysToAutomaticity).toBeGreaterThan(empty.daysToAutomaticity)
  })

  it('counts a date repeated in the record once', () => {
    const once = projectAutomaticity([{ date: '2026-01-01', performed: true }])
    const twice = projectAutomaticity([
      { date: '2026-01-01', performed: true },
      { date: '2026-01-01', performed: true },
    ])
    expect(twice.currentStrength).toBe(once.currentStrength)
    expect(twice.adherenceRate).toBe(once.adherenceRate)
  })
})
