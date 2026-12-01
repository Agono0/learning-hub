/**
 * @file packages/core/tests/catalog.test.ts
 * @description Every transition, its duration and its reduced version (spec 16.70 TRN-001).
 *
 * The cases follow the rules in order: nothing runs past the budget, every entry has a reduced version,
 * reduced motion means less motion rather than a faster animation, and the app has no parallax.
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_TRANSITION_MS,
  NO_PARALLAX,
  TRANSITIONS,
  durationFor,
  everyEntryReduced,
  overBudgetIds,
  transitionFor,
} from '../src/transitions/catalog'

describe('TRN-001 transition catalog', () => {
  it('keeps every transition under the budget', () => {
    expect(MAX_TRANSITION_MS).toBe(300)
    expect(overBudgetIds()).toEqual([])
    expect(transitionFor('screen')).not.toBeNull()
    expect(transitionFor('nope')).toBeNull()
  })

  it('gives every entry a reduced version', () => {
    expect(everyEntryReduced()).toBe(true)
    for (const transition of Object.values(TRANSITIONS)) {
      expect(['fade', 'none']).toContain(transition.reduced)
    }
  })

  it('runs at its own duration, or the reduced one', () => {
    const screen = TRANSITIONS.screen!
    expect(durationFor(screen, false)).toBe(screen.ms)
    expect(durationFor(screen, true)).toBe(120)
    expect(durationFor(TRANSITIONS.page!, true)).toBe(0)
  })

  it('never uses parallax', () => {
    expect(NO_PARALLAX).toBe(true)
  })
})
