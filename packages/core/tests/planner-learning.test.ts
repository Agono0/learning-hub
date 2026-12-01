import { describe, expect, it } from 'vitest'
import {
  LEARNED_MIN_SAMPLES,
  LEARNING_STATEMENT,
  hasPredictionField,
  learnedEstimates,
  resetLearned,
  suggestEstimate,
  type CompletedItem,
} from '../src/planner/learning'

const items = (kind: string, minutes: number[]): CompletedItem[] =>
  minutes.map((m) => ({ kind, minutes: m }))

describe('learned estimates (PLN-156)', () => {
  it('needs five completed items and learns nothing below that', () => {
    expect(LEARNED_MIN_SAMPLES).toBe(5)
    expect(learnedEstimates(items('reading', [10, 12, 14, 16]))).toEqual([])
    const learned = learnedEstimates(items('reading', [10, 12, 14, 16, 20]))
    expect(learned).toEqual([{ kind: 'reading', medianMinutes: 14, sampleCount: 5 }])
  })

  it('uses the median, not the mean, so one long session does not move it', () => {
    const learned = learnedEstimates(items('reading', [10, 10, 12, 12, 300]))
    expect(learned[0]!.medianMinutes).toBe(12)
  })

  it('ignores zero and negative durations', () => {
    const learned = learnedEstimates(items('reading', [0, -5, 10, 10, 10, 10, 10]))
    expect(learned[0]).toMatchObject({ medianMinutes: 10, sampleCount: 5 })
  })

  it('suggests a value and says where it came from, and offers nothing without history', () => {
    const learned = learnedEstimates(items('reading', [10, 12, 14, 16, 20]))
    const suggestion = suggestEstimate('reading', 25, learned)!
    expect(suggestion.suggested).toBe(14)
    expect(suggestion.defaultValue).toBe(25)
    expect(suggestion.message).toContain('5 reading items')
    expect(suggestEstimate('writing', 25, learned)).toBeNull()
  })

  it('states what it uses and what it refuses in two lines', () => {
    expect(LEARNING_STATEMENT.uses).toContain('your own finished tasks')
    expect(LEARNING_STATEMENT.refuses).toContain('never predicts a grade')
    expect(LEARNING_STATEMENT.refuses).toContain('another account')
  })

  it('recognises a grade or score field as something the planner must never return', () => {
    expect(hasPredictionField({ medianMinutes: 12, sampleCount: 5 })).toBe(false)
    expect(hasPredictionField({ predictedGrade: 'B' })).toBe(true)
    expect(hasPredictionField({ passChance: 0.8 })).toBe(true)
  })

  it('resets every learned value in one action', () => {
    expect(resetLearned()).toEqual({ estimates: [], accepted: {} })
  })
})
