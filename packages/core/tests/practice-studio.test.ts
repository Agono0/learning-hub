import { describe, expect, it } from 'vitest'
import {
  evaluatePractice,
  practiceControlsSchema,
  resolveControls,
  type PracticeAttempt,
} from '../src/practice-studio'

const controls = (over: Record<string, unknown> = {}) => practiceControlsSchema.parse(over)
const attempt = (score: number, over: Partial<PracticeAttempt> = {}): PracticeAttempt => ({
  itemKey: `item-${Math.random().toString(36).slice(2, 8)}`,
  score,
  hintsUsed: 0,
  latencyMs: 40_000,
  ...over,
})

describe('practice controls', () => {
  it('fills defaults and bounds every dial', () => {
    const c = controls()
    expect(c).toMatchObject({
      scaffoldStage: 3,
      loadBudget: 4,
      hintBudget: 3,
      expertise: 0,
      itemCount: 8,
    })
    expect(() => controls({ loadBudget: 10 })).toThrow()
    expect(() => controls({ loadBudget: 0 })).toThrow()
    expect(() => controls({ scaffoldStage: 5 })).toThrow()
    expect(() => controls({ itemCount: 0 })).toThrow()
  })

  it('skips worked-example stages for an experienced learner and says so', () => {
    const r = resolveControls(controls({ scaffoldStage: 1, expertise: 1.5 }))
    expect(r.scaffoldStage).toBe(3)
    expect(r.adjustments[0]).toMatch(/expertise_reversal/)
  })

  it('leaves a novice on the stage they chose', () => {
    expect(resolveControls(controls({ scaffoldStage: 1, expertise: 0 })).scaffoldStage).toBe(1)
  })

  it('caps a full-problem sitting at twice the load budget', () => {
    const r = resolveControls(controls({ scaffoldStage: 4, loadBudget: 3, itemCount: 20 }))
    expect(r.itemCount).toBe(6)
    expect(r.adjustments.some((a) => a.startsWith('load_cap'))).toBe(true)
  })

  it('does not cap below stage 4', () => {
    expect(
      resolveControls(controls({ scaffoldStage: 3, loadBudget: 3, itemCount: 20 })).itemCount,
    ).toBe(20)
  })
})

describe('evaluatePractice', () => {
  it('holds with too few attempts', () => {
    const e = evaluatePractice([attempt(1), attempt(1)], controls())
    expect(e.move).toBe('hold')
    expect(e.nextStage).toBe(3)
    expect(e.reasons[0]).toMatch(/too_few_attempts/)
  })

  it('fades one stage when the learner is succeeding with little help', () => {
    const e = evaluatePractice([attempt(1), attempt(0.9), attempt(1), attempt(0.8)], controls())
    expect(e.move).toBe('fade')
    expect(e.nextStage).toBe(4)
    expect(e.accuracy).toBe(1)
  })

  it('never fades past stage 4', () => {
    const e = evaluatePractice([attempt(1), attempt(1), attempt(1)], controls({ scaffoldStage: 4 }))
    expect(e.move).toBe('hold')
    expect(e.nextStage).toBe(4)
  })

  it('steps back one stage on low accuracy', () => {
    const e = evaluatePractice([attempt(0.2), attempt(0.3), attempt(0.6), attempt(0.1)], controls())
    expect(e.move).toBe('rescaffold')
    expect(e.nextStage).toBe(2)
  })

  it('does not step back below stage 1', () => {
    const e = evaluatePractice([attempt(0), attempt(0), attempt(0)], controls({ scaffoldStage: 1 }))
    expect(e.move).toBe('hold')
    expect(e.nextStage).toBe(1)
  })

  it('names overload when errors, hints and slowness agree', () => {
    const slow = { latencyMs: 200_000, hintsUsed: 3 }
    const e = evaluatePractice(
      [attempt(0.2, slow), attempt(0.4, slow), attempt(0.3, slow)],
      controls(),
    )
    expect(e.loadBand).toBe('overload')
    expect(e.move).toBe('rescaffold')
  })

  it('names underload for fast, correct, unaided work', () => {
    const fast = { latencyMs: 5_000 }
    const e = evaluatePractice([attempt(1, fast), attempt(1, fast), attempt(1, fast)], controls())
    expect(e.loadBand).toBe('underload')
  })

  it('holds when hint use is heavy even at good accuracy', () => {
    const e = evaluatePractice(
      [attempt(1, { hintsUsed: 1 }), attempt(1, { hintsUsed: 1 }), attempt(1, { hintsUsed: 1 })],
      controls({ hintBudget: 4 }),
    )
    expect(e.hintShare).toBe(0.75)
    expect(e.move).toBe('hold')
  })

  it('treats any hint as full reliance when the hint budget is zero', () => {
    const e = evaluatePractice([attempt(1, { hintsUsed: 1 })], controls({ hintBudget: 0 }))
    expect(e.hintShare).toBe(1)
  })

  it('reports overconfidence from the confidence gap', () => {
    const e = evaluatePractice(
      [
        attempt(0.4, { confidence: 0.9 }),
        attempt(0.5, { confidence: 0.9 }),
        attempt(0.6, { confidence: 0.9 }),
      ],
      controls(),
    )
    expect(e.calibrationGap).toBeGreaterThan(0.25)
    expect(e.reasons.some((r) => r.startsWith('overconfident'))).toBe(true)
  })

  it('has a null calibration gap when no confidence was given', () => {
    expect(evaluatePractice([attempt(1)], controls()).calibrationGap).toBeNull()
  })

  it('handles an empty sitting', () => {
    const e = evaluatePractice([], controls())
    expect(e).toMatchObject({ attempts: 0, accuracy: 0, move: 'hold', loadBand: 'optimal' })
  })

  it('is deterministic for the same input', () => {
    const rows = [
      attempt(1, { itemKey: 'a' }),
      attempt(0.8, { itemKey: 'b' }),
      attempt(0.9, { itemKey: 'c' }),
    ]
    expect(evaluatePractice(rows, controls())).toEqual(evaluatePractice(rows, controls()))
  })
})
