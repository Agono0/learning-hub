import { describe, expect, it } from 'vitest'
import {
  examBlockPresentation,
  examInterpolation,
  examNavPlacement,
  examSentence,
  examSurfaceDirection,
} from '../src/exam-sim/direction'

describe('the exam surface direction (ARE-063 rule 1)', () => {
  it('follows the exam language, not the UI locale', () => {
    expect(examSurfaceDirection('ar')).toBe('rtl')
    expect(examSurfaceDirection('ar-EG')).toBe('rtl')
    expect(examSurfaceDirection('en')).toBe('ltr')
    expect(examSurfaceDirection('fr')).toBe('ltr')
  })
})

describe('exam chrome placement (ARE-063 rule 2)', () => {
  it('keeps question numbers inline-start and swaps the two buttons', () => {
    const ltr = examNavPlacement('ltr')
    const rtl = examNavPlacement('rtl')
    expect(ltr.questionNumberSide).toBe('inline-start')
    expect(rtl.questionNumberSide).toBe('inline-start')
    expect(ltr.previousSide).toBe('start')
    expect(rtl.previousSide).toBe('end')
    expect(ltr.nextSide).toBe('end')
    expect(rtl.nextSide).toBe('start')
  })

  it('leaves the timer where it is in both directions', () => {
    expect(examNavPlacement('ltr').timerSide).toBe(examNavPlacement('rtl').timerSide)
  })
})

describe('mixed-direction question content (ARE-064)', () => {
  it('does not mirror a pure Latin option inside an Arabic question', () => {
    expect(examBlockPresentation('Paris', 'rtl')).toEqual({ dir: 'ltr', align: 'left' })
  })

  it('gives Arabic content the surface direction', () => {
    expect(examBlockPresentation('القاهرة', 'rtl')).toEqual({ dir: 'rtl', align: 'start' })
    expect(examBlockPresentation('القاهرة', 'ltr')).toEqual({ dir: 'ltr', align: 'start' })
  })

  it('keeps a mixed pair in the surface direction', () => {
    expect(examBlockPresentation('Cairo القاهرة', 'rtl')).toEqual({ dir: 'rtl', align: 'start' })
  })

  it('treats pure Latin in a Latin exam as ordinary start-aligned text', () => {
    expect(examBlockPresentation('Paris', 'ltr')).toEqual({ dir: 'ltr', align: 'start' })
  })

  it('isolates an interpolated value so punctuation stays put', () => {
    expect(examInterpolation('Paris')).toBe('\u2068Paris\u2069')
    expect(examSentence('Answer {0} is correct!', ['Paris'])).toBe(
      'Answer \u2068Paris\u2069 is correct!',
    )
  })

  it('leaves a template placeholder alone when no value is supplied', () => {
    expect(examSentence('Answer {1}', ['only'])).toBe('Answer {1}')
  })
})
