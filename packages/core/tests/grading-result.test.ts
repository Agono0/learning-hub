import { describe, expect, it } from 'vitest'
import { RESULT_FIELDS, buildResult, resultFile } from '../src/grading/result'

const base = {
  submissionId: 1,
  released: true,
  mark: 16,
  maximum: 20,
  band: 'Ready',
  criteria: [{ criterionId: 'accuracy', level: 'good', points: 12, note: 'The scale is right.' }],
  overallNote: 'Tidy.',
  releaseDate: '3 Nov 2026',
  history: [{ previousTotal: 14, newTotal: 16, at: 2, reason: 'second read' }],
  passThreshold: 10,
}

describe('the learner result', () => {
  it('shows the mark, band, criteria and release date, and no aggregate', () => {
    const result = buildResult(base)
    expect(result).toMatchObject({
      mark: 16,
      band: 'Ready',
      releaseDate: '3 Nov 2026',
      passState: 'passed',
    })
    expect(result.criteria).toHaveLength(1)
    expect(result.history[0]).toMatchObject({ previousTotal: 14, newTotal: 16 })
    for (const banned of ['average', 'rank', 'percentile', 'distribution', 'position']) {
      expect(RESULT_FIELDS.some((field) => field.toLowerCase().includes(banned))).toBe(false)
    }
  })

  it('reveals nothing while held or before release', () => {
    const held = buildResult({ ...base, heldReason: 'checking a file' })
    expect(held).toMatchObject({
      released: false,
      mark: null,
      band: null,
      criteria: [],
      heldReason: 'checking a file',
    })
    expect(held.history).toEqual([])
    const notYet = buildResult({ ...base, released: false })
    expect(notYet).toMatchObject({ released: false, mark: null, passState: null })
  })

  it('writes the same fields to the file', () => {
    const file = resultFile(buildResult(base), { mark: 'Mark', band: 'Band', date: 'Released' })
    expect(file).toContain('Mark: 16 / 20')
    expect(file).toContain('Band: Ready')
    expect(file).toContain('accuracy good 12')
    expect(file).toContain('14 to 16: second read')
  })
})
