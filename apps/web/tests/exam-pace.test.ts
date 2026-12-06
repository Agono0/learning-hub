import { describe, expect, it } from 'vitest'
import { paceHint } from '../src/lib/exam-pace'

describe('exam setup pace hint', () => {
  it('states seconds per question', () => {
    expect(paceHint(10, 15)).toBe('About 90 seconds per question.')
  })
  it('warns when tight and when loose', () => {
    expect(paceHint(30, 5)).toMatch(/tight/)
    expect(paceHint(5, 45)).toMatch(/Plenty of time/)
  })
  it('is empty for bad input', () => {
    expect(paceHint(0, 10)).toBe('')
    expect(paceHint(10, NaN)).toBe('')
  })
})

describe('paceHintParts', () => {
  it('gives the same pace as the English line, as data', async () => {
    const { paceHintParts } = await import('../src/lib/exam-pace')
    expect(paceHintParts(10, 15)).toEqual({ perQuestionSeconds: 90, note: null })
    expect(paceHintParts(30, 5)).toEqual({ perQuestionSeconds: 10, note: 'tight' })
    expect(paceHintParts(5, 45)).toEqual({ perQuestionSeconds: 540, note: 'loose' })
    expect(paceHintParts(0, 15)).toBeNull()
  })
})
