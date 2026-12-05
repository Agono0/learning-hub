import { describe, expect, it } from 'vitest'
import { calculateMetacognitiveReport, type JudgmentOfLearning } from '../src/metacognition/index.js'

/** n trials all at the same confidence and outcome, so the bias is exact. */
function trials(confidence: number, outcome: number, n = 8): JudgmentOfLearning[] {
  return Array.from({ length: n }, () => ({ confidence, outcome, latencyMs: 500 }))
}

describe('metacognitive guidance keys', () => {
  it('names a catalog key when there are no trials', () => {
    const report = calculateMetacognitiveReport([])
    expect(report.guidanceKey).toBe('metacognition.guidance.none')
    expect(report.guidance).toBe('No judgment trials recorded yet. Practice cards to measure calibration.')
  })

  it('names the fluency-illusion key above a 0.25 bias', () => {
    const report = calculateMetacognitiveReport(trials(0.9, 0, 8))
    expect(report.status).toBe('fluency_illusion')
    expect(report.guidanceKey).toBe('metacognition.guidance.fluency_illusion')
  })

  it('names the mild-overconfidence key between a 0.1 and a 0.25 bias', () => {
    const report = calculateMetacognitiveReport(trials(0.6, 0.4, 8))
    expect(report.status).toBe('mild_overconfidence')
    expect(report.guidanceKey).toBe('metacognition.guidance.mild_overconfidence')
  })

  it('names the underconfidence key below a -0.15 bias', () => {
    const report = calculateMetacognitiveReport(trials(0.4, 0.9, 8))
    expect(report.status).toBe('underconfident')
    expect(report.guidanceKey).toBe('metacognition.guidance.underconfident')
  })

  it('names the aligned key inside the neutral band', () => {
    const report = calculateMetacognitiveReport(trials(0.8, 0.8, 8))
    expect(report.status).toBe('expertly_calibrated')
    expect(report.guidanceKey).toBe('metacognition.guidance.aligned')
  })

  it('keeps the English sentence as the fallback for a host with no translator', () => {
    const report = calculateMetacognitiveReport(trials(0.6, 0.4, 8))
    expect(report.guidance).toContain('Mild overconfidence')
    expect(report.guidanceKey).not.toBe(report.guidance)
  })

  it('gives every status a distinct key under one namespace', () => {
    const keys = [
      calculateMetacognitiveReport([]).guidanceKey,
      calculateMetacognitiveReport(trials(0.9, 0, 8)).guidanceKey,
      calculateMetacognitiveReport(trials(0.6, 0.4, 8)).guidanceKey,
      calculateMetacognitiveReport(trials(0.4, 0.9, 8)).guidanceKey,
      calculateMetacognitiveReport(trials(0.8, 0.8, 8)).guidanceKey,
    ]
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(key.startsWith('metacognition.guidance.')).toBe(true)
  })
})
