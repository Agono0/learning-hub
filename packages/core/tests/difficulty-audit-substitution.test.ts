/**
 * @file difficulty-audit-substitution.test.ts
 * @description The substitution target follows headroom rather than always naming
 * practice testing, and the plan speaks in the audit window (spec 19.63: PLN-558).
 */

import { describe, expect, it } from 'vitest'
import { substitutionPlan } from '../src/difficulty-audit/index'
import type { SelfReportedBehavior } from '../src/difficulty-audit/index'

function behavior(minutes: Record<string, number>, windowDays = 7): SelfReportedBehavior {
  return { windowDays, minutesByTechnique: minutes }
}

describe('substitution target', () => {
  it('names practice testing when the learner does none', () => {
    const plan = substitutionPlan(behavior({ rereading: 60 }))
    expect(plan[0]?.toId).toBe('practice_testing')
  })

  it('moves to a technique with headroom when practice testing already dominates', () => {
    const plan = substitutionPlan(behavior({ rereading: 40, practice_testing: 60 }))
    expect(plan[0]?.toId).not.toBe('practice_testing')
    expect(plan[0]?.toId).toBe('distributed_practice')
  })

  it('never targets the technique it is taking minutes from', () => {
    const plan = substitutionPlan(behavior({ highlighting: 50, summarization: 50 }))
    for (const step of plan) expect(step.toId).not.toBe(step.fromId)
  })
})

describe('the plan speaks in the audit window', () => {
  it('says the window length, not a week', () => {
    const plan = substitutionPlan(behavior({ rereading: 60 }, 14))
    expect(plan[0]?.how).toContain('min over 14 days')
    expect(plan[0]?.how).not.toContain('min/week')
  })

  it('uses the default week when the window is seven days', () => {
    const plan = substitutionPlan(behavior({ rereading: 60 }))
    expect(plan[0]?.how).toContain('min over 7 days')
  })
})
