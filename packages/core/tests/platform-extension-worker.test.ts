import { describe, expect, it } from 'vitest'
import {
  blockingPosture,
  chromeAwareLayers,
  DNR_BUILDER,
  reapplyOnColdStart,
  rulesAfterLockEnds,
} from '../src/platform-extension-worker'
import { buildDnrRules } from '../src/focus-lock'

describe('PLAT-1015 focus enforcer service worker', () => {
  it('rule 1: the worker applies core’s builder and computes nothing itself', () => {
    expect(DNR_BUILDER).toBe(buildDnrRules)
  })

  it('rule 2: an active lock blocks whether the state is certain or not', () => {
    expect(blockingPosture({ active: true, certain: true })).toBe('block')
    expect(blockingPosture({ active: true, certain: false })).toBe('block')
    expect(blockingPosture({ active: false, certain: true })).toBe('none')
  })

  it('acceptance 1: a lock that ended leaves no rules', () => {
    expect(rulesAfterLockEnds()).toEqual([])
  })

  it('acceptance 2: a cold worker with a cached active lock re-applies blocking', () => {
    expect(reapplyOnColdStart(true)).toBe('block')
    expect(reapplyOnColdStart(false)).toBe('none')
  })

  it('rule 3: chrome awareness lives in one layer', () => {
    expect(chromeAwareLayers()).toBe(1)
  })
})
