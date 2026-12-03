/** Published layout limits (DSG-405). */
import { describe, expect, it } from 'vitest'
import {
  LAYOUT_LIMITS,
  LIMIT_WARNING_RATIO,
  checkLayoutLimits,
  checkLimit,
  configDepthProblem,
  jsonBytes,
  limitRejection,
  limitViolations,
  limitWarnings,
  nestingDepth,
} from '../src/designer/limits'

describe('boundaries', () => {
  it('accepts the maximum and rejects one past it', () => {
    expect(checkLimit('placementsPerLayout', LAYOUT_LIMITS.placementsPerLayout).ok).toBe(true)
    const over = checkLimit('placementsPerLayout', LAYOUT_LIMITS.placementsPerLayout + 1)
    expect(over.ok).toBe(false)
    expect(limitRejection(over)).toEqual({ limit: 'placementsPerLayout', current: 301, max: 300 })
  })

  it('warns at ninety percent and not before', () => {
    expect(LIMIT_WARNING_RATIO).toBe(0.9)
    expect(checkLimit('placementsPerLayout', 270).near).toBe(true)
    expect(checkLimit('placementsPerLayout', 269).near).toBe(false)
    expect(checkLimit('placementsPerLayout', 300).near).toBe(false)
  })

  it('checks every reported usage in one pass', () => {
    const checks = checkLayoutLimits({ placements: 10, layouts: 21, widgetBlocks: 200 })
    expect(limitViolations(checks).map((c) => c.limit)).toEqual(['layoutsPerAccount'])
    expect(limitWarnings(checkLayoutLimits({ placements: 280 })).map((c) => c.limit)).toEqual([
      'placementsPerLayout',
    ])
  })
})

describe('nesting', () => {
  it('measures depth and rejects deeper config with its path', () => {
    expect(nestingDepth({ a: { b: 1 } })).toBe(2)
    const deep = { a: { b: { c: { d: { e: { f: { g: { h: { i: 1 } } } } } } } } }
    const problem = configDepthProblem(deep)
    expect(problem).not.toBeNull()
    expect(problem?.limit).toBe('configNestingDepth')
    expect(problem?.path).toContain('$.a.b')
    expect(configDepthProblem({ a: 1 })).toBeNull()
  })

  it('measures a stored payload in bytes', () => {
    expect(jsonBytes({ a: 'é' })).toBeGreaterThan(6)
  })
})
