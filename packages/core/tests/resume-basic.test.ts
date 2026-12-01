import { describe, expect, it } from 'vitest'
import {
  FAR_AHEAD_PERCENT,
  RESUME_SAVE_IDLE_MS,
  clampPercent,
  farAheadPrompt,
  resumePoint,
  shouldSavePosition,
  startWordFor,
} from '../src/resume/basic'

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')

describe('resume position', () => {
  it('starts a 1000 word text at word 500 for 50 percent', () => {
    expect(startWordFor(50, 1000)).toBe(500)
  })

  it('clamps a position below 0 and above 100', () => {
    expect(clampPercent(-10)).toBe(0)
    expect(clampPercent(150)).toBe(100)
    expect(startWordFor(-10, 1000)).toBe(0)
    expect(startWordFor(150, 1000)).toBe(1000)
  })

  it('opens at the percentage when there is no anchor', () => {
    expect(resumePoint({ percent: 42, text: words(100) })).toEqual({
      percent: 42,
      estimated: false,
      ambiguous: false,
    })
  })

  it('prefers a resolved anchor over the stored percentage', () => {
    const text = words(100)
    const start = text.indexOf('w60')
    const anchor = {
      version: 1,
      quote: 'w60',
      prefix: 'w59 ',
      suffix: ' w61',
      start,
    }
    const point = resumePoint({ percent: 10, anchor, text })
    expect(point.estimated).toBe(false)
    expect(point.percent).toBeGreaterThan(50)
  })

  it('falls back to the percentage and says so when the anchor is gone', () => {
    const anchor = { version: 1, quote: 'a phrase that is gone', prefix: '', suffix: '', start: 0 }
    const point = resumePoint({ percent: 30, anchor, text: words(50) })
    expect(point).toEqual({ percent: 30, estimated: true, ambiguous: false })
  })

  it('asks when another device is far enough ahead', () => {
    expect(farAheadPrompt(30, 65)).toBe(true)
    expect(farAheadPrompt(30, 30 + FAR_AHEAD_PERCENT)).toBe(true)
    expect(farAheadPrompt(30, 45)).toBe(false)
    expect(farAheadPrompt(80, 10)).toBe(false)
  })

  it('saves only once the reader stopped scrolling', () => {
    expect(shouldSavePosition(RESUME_SAVE_IDLE_MS, false)).toBe(true)
    expect(shouldSavePosition(RESUME_SAVE_IDLE_MS, true)).toBe(false)
    expect(shouldSavePosition(RESUME_SAVE_IDLE_MS - 1, false)).toBe(false)
  })
})
