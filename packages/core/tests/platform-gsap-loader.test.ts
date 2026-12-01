import { describe, expect, it } from 'vitest'
import {
  gsapInInitialChunk,
  loaderChecksMotion,
  loaderContract,
  loaderModuleCount,
  moduleScopeImportsAllowed,
  typeOnlyImportsExecute,
} from '../src/platform-gsap-loader'

describe('lazy gsap loader (PLAT-986)', () => {
  it('is the only runtime gsap touch and never at module scope (rules 1, 3)', () => {
    expect(loaderModuleCount()).toBe(1)
    expect(moduleScopeImportsAllowed()).toBe(false)
    expect(typeOnlyImportsExecute()).toBe(false)
  })

  it('loads once and registers ScrollTrigger once (rule 2, acceptance 2)', () => {
    expect(loaderContract()).toEqual({
      cached: true,
      loadsOnce: true,
      registersScrollTriggerOnce: true,
    })
  })

  it('leaves motion checks and the bundle to the caller (rules 4-5)', () => {
    expect(loaderChecksMotion()).toBe(false)
    expect(gsapInInitialChunk()).toBe(false)
  })
})
