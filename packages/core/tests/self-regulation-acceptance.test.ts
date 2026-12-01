/**
 * @file packages/core/tests/self-regulation-acceptance.test.ts
 * @description Acceptance checks for spec folder 46 (MTC-501 Socratic ladder,
 * MTC-601 confusion pairs). Behaviour already correct on main; the lane's job
 * was to pin it against the spec's acceptance list.
 */

import { describe, expect, it } from 'vitest'
import { evaluateSocraticTurn, type SocraticCardContext } from '../src/socratic-ladder'
import { detectConfusionPairs } from '../src/weakness'

const context: SocraticCardContext = {
  topic: 'Cell energy',
  prompt: 'Which organelle produces ATP?',
  targetAnswer: 'Mitochondria',
}

describe('46 MTC-501 Socratic ladder guards', () => {
  it('refuses to reveal the answer at rung 4 with zero attempts', () => {
    const out = evaluateSocraticTurn({
      context,
      userTranscript: 'I give up, just tell me',
      currentRung: 4,
      attemptCount: 0,
    })
    expect(out.nextRung).toBe(2)
    expect(out.revealedAnswer).toBe(false)
  })

  it('reveals at rung 4 once the learner has attempted', () => {
    const out = evaluateSocraticTurn({
      context,
      userTranscript: 'I give up, just tell me',
      currentRung: 3,
      attemptCount: 2,
    })
    expect(out.nextRung).toBe(4)
    expect(out.revealedAnswer).toBe(true)
  })

  it('starts an empty transcript at rung 1 without revealing', () => {
    const out = evaluateSocraticTurn({
      context,
      userTranscript: '',
      currentRung: 3,
      attemptCount: 1,
    })
    expect(out.nextRung).toBe(1)
    expect(out.revealedAnswer).toBe(false)
  })

  it('names the first letter and the length at rung 2', () => {
    const out = evaluateSocraticTurn({
      context,
      userTranscript: 'I need a hint',
      currentRung: 1,
      attemptCount: 1,
    })
    expect(out.nextRung).toBe(2)
    expect(out.spokenReply).toContain('M')
    expect(out.spokenReply).toContain(String(context.targetAnswer.length))
  })
})

describe('46 MTC-601 confusion pairs', () => {
  const previews = new Map([
    [3, 'Mitochondria'],
    [9, 'Chloroplast'],
  ])

  it('merges 9:3 and 3:9 into one pair with a count of two', () => {
    const pairs = detectConfusionPairs(
      [
        { cardId: 3, grade: 1, createdAt: '2026-01-01T10:00:00Z' },
        { cardId: 9, grade: 1, createdAt: '2026-01-01T10:00:30Z' },
        { cardId: 9, grade: 1, createdAt: '2026-01-02T10:00:00Z' },
        { cardId: 3, grade: 1, createdAt: '2026-01-02T10:00:40Z' },
      ],
      previews,
    )
    expect(pairs).toHaveLength(1)
    expect(pairs[0]!.failCoOccurrenceCount).toBe(2)
  })

  it('does not pair failures six minutes apart', () => {
    const pairs = detectConfusionPairs(
      [
        { cardId: 3, grade: 1, createdAt: '2026-01-01T10:00:00Z' },
        { cardId: 9, grade: 1, createdAt: '2026-01-01T10:06:00Z' },
      ],
      previews,
    )
    expect(pairs).toHaveLength(0)
  })
})
