/**
 * @file packages/core/tests/steps.test.ts
 * @description Step n of m, and going back without losing anything (spec 16.67 OBS-003).
 *
 * The cases follow the rules in order: the step text, going back, the draft, and an exit confirmation
 * only when there is something to lose.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  canGoBack,
  canGoForward,
  exitNeedsConfirm,
  goBack,
  goForward,
  shouldSaveDraft,
  stepText,
} from '../src/cognitive/steps'

const en = createTranslator('en')
const ar = createTranslator('ar')

describe('OBS-003 progress in multi step flows', () => {
  it('says which step the reader is on', () => {
    expect(stepText({ step: 2, total: 5 }, en)).toBe('Step 2 of 5')
    expect(stepText({ step: 2, total: 5 }, ar)).toContain('2')
  })

  it('goes back and forward, and stops at both ends', () => {
    expect(canGoBack({ step: 1, total: 3 })).toBe(false)
    expect(goBack({ step: 1, total: 3 })).toEqual({ step: 1, total: 3 })
    expect(goBack({ step: 2, total: 3 })).toEqual({ step: 1, total: 3 })
    expect(canGoForward({ step: 3, total: 3 })).toBe(false)
    expect(goForward({ step: 3, total: 3 })).toEqual({ step: 3, total: 3 })
    expect(goForward({ step: 1, total: 3 })).toEqual({ step: 2, total: 3 })
  })

  it('keeps the total when it moves, so going back is lossless', () => {
    const flow = { step: 3, total: 6 }
    expect(goBack(flow).total).toBe(6)
    expect(goBack(goBack(flow))).toEqual({ step: 1, total: 6 })
  })

  it('asks before leaving only when there is something to lose', () => {
    expect(exitNeedsConfirm(true)).toBe(true)
    expect(exitNeedsConfirm(false)).toBe(false)
    expect(shouldSaveDraft(true)).toBe(true)
    expect(shouldSaveDraft(false)).toBe(false)
  })
})
