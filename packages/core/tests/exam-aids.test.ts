import { describe, expect, it } from 'vitest'
import {
  aidAffectsGrading,
  audioHealthCheck,
  combineTimeFactors,
  completableWithoutDrag,
  dictationVariant,
  extendedDurationMs,
  hoverReveal,
  resolveAids,
  targetMeetsMinimum,
  timerDisplay,
  warningChannels,
} from '../src/exam-rules/aids'

describe('exam aids (ARE-122, ARE-124)', () => {
  it('applies requested aids the profile allows', () => {
    const r = resolveAids(['line-focus', 'large-font'], { lockedOff: [] })
    expect(r.applied).toEqual(['line-focus', 'large-font'])
    expect(r.refused).toEqual([])
    expect(r.notices).toEqual([])
  })

  it('refuses locked aids and says so before the start', () => {
    const r = resolveAids(['line-focus', 'text-spacing'], { lockedOff: ['line-focus'] })
    expect(r.applied).toEqual(['text-spacing'])
    expect(r.notices).toEqual([{ kind: 'locked', aid: 'line-focus' }])
  })

  it('keeps tashkeel unless the exam reads without diacritics', () => {
    expect(resolveAids(['tashkeel'], { lockedOff: [] }).applied).toEqual(['tashkeel'])
    const r = resolveAids(['tashkeel'], { lockedOff: [], readingWithoutDiacritics: true })
    expect(r.applied).toEqual([])
    expect(r.notices).toEqual([{ kind: 'tashkeel-unavailable' }])
  })

  it('drops unknown names and duplicates', () => {
    expect(
      resolveAids(['large-font', 'large-font', 'sparkles'], { lockedOff: [] }).applied,
    ).toEqual(['large-font'])
  })

  it('warns that a hidden timer is still enforced', () => {
    const r = resolveAids(['hide-timer'], { lockedOff: [] })
    expect(r.notices).toEqual([{ kind: 'timer-hidden-but-enforced' }])
    expect(timerDisplay(r.applied)).toEqual({ visible: false, enforced: true, warnOnlyAtEnd: true })
    expect(timerDisplay([])).toEqual({ visible: true, enforced: true, warnOnlyAtEnd: false })
  })

  it('never changes grading', () => {
    expect(aidAffectsGrading('large-font')).toBe(false)
  })
})

describe('extended time and motor access (ARE-123)', () => {
  it('stacks factors by multiplication and caps at 3x', () => {
    expect(combineTimeFactors([1.25, 1.5])).toBe(1.875)
    expect(combineTimeFactors([2, 2])).toBe(3)
    expect(combineTimeFactors([])).toBe(1)
  })

  it('ignores factors below one and non-finite values', () => {
    expect(combineTimeFactors([0.5, Number.NaN, Infinity, 1.5])).toBe(1.5)
  })

  it('extends a duration and rounds to whole milliseconds', () => {
    expect(extendedDurationMs(3_600_000, [1.5])).toBe(5_400_000)
    expect(extendedDurationMs(0, [2])).toBe(0)
    expect(extendedDurationMs(-5, [2])).toBe(0)
  })

  it('checks the 44 pixel minimum on both sides', () => {
    expect(targetMeetsMinimum(44, 44)).toBe(true)
    expect(targetMeetsMinimum(44, 43)).toBe(false)
  })

  it('needs a tap alternative for ordering and matching', () => {
    expect(completableWithoutDrag('ordering', false)).toBe(false)
    expect(completableWithoutDrag('ordering', true)).toBe(true)
    expect(completableWithoutDrag('matching', false)).toBe(false)
    expect(completableWithoutDrag('typed', false)).toBe(true)
  })
})

describe('hearing accommodations (ARE-125)', () => {
  it('always includes a visual banner and never relies on sound alone', () => {
    expect(warningChannels({ soundOn: true, hapticsAvailable: false })).toEqual([
      'visual-banner',
      'sound',
    ])
    expect(warningChannels({ soundOn: false, hapticsAvailable: true })).toEqual([
      'visual-banner',
      'haptic',
    ])
    expect(warningChannels({ soundOn: false, hapticsAvailable: false })).toEqual(['visual-banner'])
  })

  it('marks the transcript variant as a different skill', () => {
    expect(dictationVariant(true)).toEqual({ variant: 'transcript', skill: 'reading' })
    expect(dictationVariant(false)).toEqual({ variant: 'audio', skill: 'listening' })
  })
})

describe('motor access, the rest of it (ARE-123)', () => {
  it('gives every hover reveal a focus and a tap twin', () => {
    expect(hoverReveal('Show source')).toEqual({
      hover: 'Show source',
      focus: 'Show source',
      tap: 'Show source',
      equivalent: true,
    })
  })
})

describe('content that depends on hearing (ARE-125 rule 3)', () => {
  it('fails the health check on audio without a transcript, and names it', () => {
    const check = audioHealthCheck([
      { id: 'ok', hasAudio: true, hasTranscript: true },
      { id: 'bad', hasAudio: true, hasTranscript: false },
      { id: 'text-only', hasAudio: false, hasTranscript: false },
    ])
    expect(check.passes).toBe(false)
    expect(check.failures).toEqual(['bad'])
    expect(audioHealthCheck([])).toEqual({ failures: [], passes: true })
    expect(audioHealthCheck([{ id: 'a', hasAudio: false, hasTranscript: true }]).passes).toBe(true)
  })
})
