/**
 * @file packages/core/tests/implementation-intentions-boundaries.test.ts
 * @description Acceptance checks for IMI-101: the rubric reads whole words, a
 * repeated calendar date is one day, and obstacle coverage follows the MCII
 * shape it documents.
 */

import { describe, expect, it } from 'vitest'
import {
  evaluatePlanQuality,
  projectAutomaticity,
  type IfThenPlan,
} from '../src/implementation-intentions/ii-engine'

function plan(overrides: Partial<IfThenPlan> = {}): IfThenPlan {
  return {
    id: 'plan-test',
    goal: 'Practise recall daily',
    trigger: 'after I close my laptop at 6 pm every evening',
    triggerKind: 'event',
    action: 'open the deck and write three free-recall answers',
    ...overrides,
  }
}

describe('implementation intention rubric boundaries', () => {
  it('does not read "same" as the time cue "am"', () => {
    const vague = evaluatePlanQuality(
      plan({ trigger: 'the same each day', triggerKind: 'internal_state' }),
    )
    const timed = evaluatePlanQuality(plan({ trigger: 'at 6 pm on weekdays' }))
    expect(vague.triggerSpecificity).toBeLessThan(timed.triggerSpecificity)
    expect(vague.triggerSpecificity).toBe(50)
  })

  it('gives the time bonus when the trigger names a clock time', () => {
    const result = evaluatePlanQuality(plan({ trigger: 'at 6 pm on weekdays' }))
    expect(result.triggerSpecificity).toBeGreaterThanOrEqual(70)
  })

  it('does not read "try" inside another word as a vague action', () => {
    const result = evaluatePlanQuality(
      plan({ action: 'open the entry and write the summary line' }),
    )
    expect(result.actionOperationality).toBeGreaterThanOrEqual(80)
  })

  it('scores an obstacle response without an obstacle as bare coverage', () => {
    const result = evaluatePlanQuality(plan({ obstacleResponse: 'take a breath and start' }))
    expect(result.obstacleCoverage).toBe(15)
  })

  it('scores a full MCII pair as full coverage', () => {
    const result = evaluatePlanQuality(
      plan({ obstacle: 'phone notifications', obstacleResponse: 'put the phone in a drawer' }),
    )
    expect(result.obstacleCoverage).toBe(90)
  })
})

describe('automaticity projection boundaries', () => {
  it('counts a repeated calendar date once', () => {
    const once = projectAutomaticity([{ date: '2026-01-01', performed: true }])
    const twice = projectAutomaticity([
      { date: '2026-01-01', performed: true },
      { date: '2026-01-01', performed: true },
    ])
    expect(twice.currentStrength).toBe(once.currentStrength)
    expect(twice.adherenceRate).toBe(1)
  })

  it('treats a performed duplicate as the day performed', () => {
    const result = projectAutomaticity([
      { date: '2026-01-01', performed: false },
      { date: '2026-01-01', performed: true },
    ])
    expect(result.adherenceRate).toBe(1)
    expect(result.currentStreak).toBe(1)
  })

  it('projects a longer path for logged days that were all missed than for no log at all', () => {
    const empty = projectAutomaticity([])
    const allMissed = projectAutomaticity(
      Array.from({ length: 10 }, (_, i) => ({
        date: `2026-01-${String(i + 1).padStart(2, '0')}`,
        performed: false,
      })),
    )
    expect(allMissed.daysToAutomaticity).toBeGreaterThan(empty.daysToAutomaticity)
  })
})
