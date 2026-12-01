import { describe, expect, it } from 'vitest'
import {
  REVEAL_STAGGER_CAP_MS,
  countUpAnimatesLayout,
  countUpRendersFinalFirst,
  countUpRestartsFromCurrent,
  revealChildDelayMs,
  revealLeavesLiveTriggers,
  revealTweenDirection,
  serverRenderIsFinal,
} from '../src/platform-motion-hooks'

describe('scroll reveal (PLAT-989)', () => {
  it('caps the per-child delay so a long list still lands (rule 4, acceptance 2)', () => {
    expect(REVEAL_STAGGER_CAP_MS).toBe(260)
    expect(revealChildDelayMs(0, 40)).toBe(0)
    expect(revealChildDelayMs(3, 40)).toBe(120)
    expect(revealChildDelayMs(19, 40)).toBe(260)
    expect(revealChildDelayMs(-2, 40)).toBe(0)
  })

  it('renders the finished state first and cleans up (rules 2, 5, acceptance 1)', () => {
    expect(revealTweenDirection()).toBe('from')
    expect(serverRenderIsFinal()).toBe(true)
    expect(revealLeavesLiveTriggers()).toBe(false)
  })
})

describe('count-up (PLAT-990)', () => {
  it('renders the final number and never animates layout (rules 1, 4, acceptance 1)', () => {
    expect(countUpRendersFinalFirst()).toBe(true)
    expect(countUpAnimatesLayout()).toBe(false)
  })

  it('restarts from the current value when the target changes (rule 5)', () => {
    expect(countUpRestartsFromCurrent()).toBe(true)
  })
})
