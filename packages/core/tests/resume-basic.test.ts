import { describe, expect, it } from 'vitest'
import { SAVE_DEBOUNCE_MS, newestPerDoc, resumeView, shouldSave } from '../src/resume/basic'

const text = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')

describe('resume (RSM-001 rules 1 to 3)', () => {
  it('starts a 1000 word text at word 500 from position 50', () => {
    expect(resumeView('d1', text(1000), { percent: 50 }).fromWord).toBe(500)
  })

  it('clamps a position below zero to the start', () => {
    const view = resumeView('d1', text(100), { percent: -10 })
    expect(view.percent).toBe(0)
    expect(view.fromWord).toBe(0)
  })

  it('clamps a position above 100 to the end and marks it done', () => {
    const view = resumeView('d1', text(100), { percent: 150 })
    expect(view.percent).toBe(100)
    expect(view.done).toBe(true)
  })

  it('returns done for an empty document', () => {
    expect(resumeView('d1', '', { percent: 40 }).done).toBe(true)
  })

  it('says "start" rather than "resumed" when the position is the beginning', () => {
    expect(resumeView('d1', text(100), { percent: 0 }).noteKey).toBe('start')
  })

  it('marks the position estimated when the saved anchor cannot be found', () => {
    const anchor = {
      version: 1,
      quote: 'gamma delta',
      prefix: 'alpha beta ',
      suffix: ' epsilon',
      start: 11,
    }
    const view = resumeView('d1', 'one two three four five six seven eight', {
      percent: 42,
      anchor,
    })
    expect(view.estimated).toBe(true)
    expect(view.noteKey).toBe('positionEstimated')
    expect(view.percent).toBe(42)
  })
})

describe('saving (RSM-001 rules 6 and 7)', () => {
  it('waits for two seconds of no scrolling before saving', () => {
    expect(shouldSave(1000, 1000)).toBe(false)
    expect(shouldSave(1000 + SAVE_DEBOUNCE_MS - 1, 1000)).toBe(false)
    expect(shouldSave(1000 + SAVE_DEBOUNCE_MS, 1000)).toBe(true)
  })

  it('saves on leaving even mid scroll', () => {
    expect(shouldSave(1000, 1000, true)).toBe(true)
  })

  it('applies only the newest of three offline saves for a document', () => {
    const merged = newestPerDoc([
      { docId: 'd1', percent: 10, savedAt: 100 },
      { docId: 'd1', percent: 20, savedAt: 300 },
      { docId: 'd1', percent: 15, savedAt: 200 },
      { docId: 'd2', percent: 5, savedAt: 150 },
    ])
    expect(merged).toEqual([
      { docId: 'd2', percent: 5, savedAt: 150 },
      { docId: 'd1', percent: 20, savedAt: 300 },
    ])
  })
})
