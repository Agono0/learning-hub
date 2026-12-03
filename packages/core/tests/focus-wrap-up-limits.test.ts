/** What the wrap up must not do (spec 08 file 16, AMB-1606). */
import { describe, expect, it } from 'vitest'
import {
  PROHIBITED_WRAP_UP_ELEMENTS,
  autoplayAudio,
  celebration,
  checklistCoversWrapUp,
  requiresDeliberatePress,
  violationsPresent,
} from '../src/focus/end/wrap-up-limits'

describe('the prohibitions', () => {
  it('lists every element the wrap up may not carry', () => {
    for (const element of [
      'upsell',
      'feature-promotion',
      'rating-request',
      'newsletter',
      'countdown',
      'streak-at-risk',
      'comparison',
      'confetti',
      'autoplay-audio',
      'permission-request',
      'hidden-default-action',
    ]) {
      expect(PROHIBITED_WRAP_UP_ELEMENTS).toContain(element)
    }
  })

  it('finds a prohibited element in a rendered screen', () => {
    expect(violationsPresent(['upsell', 'countdown'])).toEqual(['upsell', 'countdown'])
    expect(violationsPresent(['summary', 'note'])).toEqual([])
  })
})

describe('celebration and defaults', () => {
  it('limits celebration to a text line when a personal record fell', () => {
    expect(celebration(true)).toBe('text-line')
    expect(celebration(false)).toBeNull()
  })

  it('never plays audio and never starts anything by itself', () => {
    expect(autoplayAudio()).toBe(false)
    expect(requiresDeliberatePress()).toBe(true)
  })

  it('is covered by the copy checklist', () => {
    expect(checklistCoversWrapUp()).toBe(true)
  })
})
