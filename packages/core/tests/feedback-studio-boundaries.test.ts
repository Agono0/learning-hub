/**
 * @file packages/core/tests/feedback-studio-boundaries.test.ts
 * @description Acceptance checks for FBS-101: cues match words, not substrings,
 * and a tie between two levels resolves to the earlier level in the documented
 * order rather than depending on iteration luck.
 */

import { describe, expect, it } from 'vitest'
import {
  classifyFeedbackStatement,
  auditFeedbackAgainstShute,
  calculateFLMetrics,
} from '../src/feedback-studio/feedback-engine'

function statement(text: string) {
  return { id: 's1', text, timing: 'immediate' as const }
}

describe('feedback classifier boundaries', () => {
  it('does not read "frank" as the normative-comparison cue "rank"', () => {
    const result = classifyFeedbackStatement(statement('Frank solved the second step correctly.'))
    expect(result.fitRisks).not.toContain('normative_comparison')
  })

  it('still detects a real normative comparison', () => {
    const result = classifyFeedbackStatement(
      statement('Your reasoning is better than most of the class on this step.'),
    )
    expect(result.fitRisks).toContain('normative_comparison')
  })

  it('does not read "smartphone" as trait praise for "smart"', () => {
    const result = classifyFeedbackStatement(
      statement('Check the smartphone reading before you record the value.'),
    )
    expect(result.fitRisks).not.toContain('trait_praise')
  })

  it('keeps trait praise when the word stands alone', () => {
    const result = classifyFeedbackStatement(statement('You are smart.'))
    expect(result.fitRisks).toContain('trait_praise')
  })

  it('resolves a tie between two levels to the earlier level in the documented order', () => {
    // One task cue ("missing", weight 1) and one process cue ("alternative", weight 1).
    const result = classifyFeedbackStatement(
      statement('The missing value suggests an alternative reading.'),
    )
    const task = result.evidence.find((e) => e.level === 'task')!
    const process = result.evidence.find((e) => e.level === 'process')!
    expect(task.score).toBe(process.score)
    expect(result.level).toBe('task')
  })

  it('reports an empty audit and an empty metric body without inventing statements', () => {
    const audit = auditFeedbackAgainstShute([])
    const metrics = calculateFLMetrics([])
    expect(audit.audits.length).toBeGreaterThan(0)
    expect(metrics.statementCount).toBe(0)
    expect(metrics.feedbackQualityIndex).toBeGreaterThanOrEqual(0)
    expect(metrics.feedbackQualityIndex).toBeLessThanOrEqual(100)
  })
})
