/**
 * @file packages/core/tests/refresh.test.ts
 * @description The display profile a screen draws with (spec 16.42 DSP-005).
 *
 * The cases follow the rules in order: ink follows the display's own rate, e-ink mode removes motion and
 * raises contrast with instant page turns, a forced mode wins over detection, and the assumed rate is
 * stated rather than guessed silently.
 */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FPS,
  DISPLAY_MODES,
  EINK_FPS,
  displayProfile,
  forcesMode,
} from '../src/display/refresh'

describe('DSP-005 refresh rate and e-ink screens', () => {
  it('draws at the display rate when the platform says what it is', () => {
    const profile = displayProfile('auto', { refreshHz: 120, eink: false })
    expect(profile.maxFps).toBe(120)
    expect(profile.animations).toBe(true)
    expect(profile.instantPageTurns).toBe(false)
  })

  it('assumes a stated rate when the platform will not say', () => {
    expect(DEFAULT_FPS).toBe(60)
    expect(displayProfile('auto', { refreshHz: null, eink: false }).maxFps).toBe(60)
    expect(displayProfile('auto', { refreshHz: 0, eink: false }).maxFps).toBe(60)
  })

  it('gives an e-ink panel no motion, more contrast and instant page turns', () => {
    const profile = displayProfile('auto', { refreshHz: 30, eink: true })
    expect(profile).toEqual({
      maxFps: EINK_FPS,
      animations: false,
      highContrast: true,
      instantPageTurns: true,
    })
  })

  it('lets a forced mode win over detection', () => {
    expect(displayProfile('eink', { refreshHz: 120, eink: false }).animations).toBe(false)
    expect(displayProfile('smooth', { refreshHz: null, eink: true }).animations).toBe(true)
    expect(forcesMode('auto')).toBe(false)
    expect(forcesMode('eink')).toBe(true)
    expect(DISPLAY_MODES).toEqual(['auto', 'smooth', 'eink'])
  })
})
