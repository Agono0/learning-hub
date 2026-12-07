/**
 * Idle detection core (S3-33): the classify thresholds (jitter / break /
 * discard), the Max Focus suppression (S3-34's idle half), the subtraction
 * cap, and the dialog action application (S3-78).
 */
import { describe, expect, it } from 'vitest'
import { applyIdleSubtraction, classifyIdle, resolveIdleThresholds } from '../src/tasks/idle'

describe('classifyIdle', () => {
  it('jitter under the ignore threshold stays active (never prompts)', () => {
    const r = classifyIdle(90_000) // 1.5 min < 2 min default
    expect(r.verdict).toBe('active')
    expect(r.subtractMs).toBe(0)
    expect(r.suppressedBy).toBeNull()
  })

  it('mid-length idle suggests a break (information, not subtraction)', () => {
    const r = classifyIdle(5 * 60_000)
    expect(r.verdict).toBe('suggest-break')
    expect(r.subtractMs).toBe(0)
  })

  it('at/over the discard threshold suggests discarding the gap', () => {
    const r = classifyIdle(12 * 60_000)
    expect(r.verdict).toBe('suggest-discard')
    expect(r.subtractMs).toBe(10 * 60_000) // capped at the threshold
  })

  it('a forgotten-overnight gap cannot wipe the whole day (cap)', () => {
    expect(classifyIdle(8 * 60 * 60_000).subtractMs).toBe(10 * 60_000)
  })

  it('negative input clamps to zero', () => {
    expect(classifyIdle(-500).verdict).toBe('active')
  })

  it('Max Focus suppresses the gate (S3-34) — honest reason on the result', () => {
    const r = classifyIdle(30 * 60_000, {}, { maxFocusActive: true })
    expect(r.verdict).toBe('active')
    expect(r.suppressedBy).toBe('max-focus')
    expect(r.subtractMs).toBe(0)
  })

  it('thresholds are configurable and validated', () => {
    const r = classifyIdle(3 * 60_000, { ignoreMs: 4 * 60_000 })
    expect(r.verdict).toBe('active') // under the raised ignore
    expect(() => resolveIdleThresholds({ ignoreMs: -1 })).toThrow(/ignoreMs/)
  })
})

describe('resolveIdleThresholds (#2089)', () => {
  it('fills the 2 min / 10 min defaults when nothing is passed', () => {
    expect(resolveIdleThresholds()).toEqual({ ignoreMs: 2 * 60_000, discardMs: 10 * 60_000 })
    expect(resolveIdleThresholds({})).toEqual({ ignoreMs: 2 * 60_000, discardMs: 10 * 60_000 })
  })

  it('fills only the half a caller left out', () => {
    expect(resolveIdleThresholds({ ignoreMs: 60_000 })).toEqual({
      ignoreMs: 60_000,
      discardMs: 10 * 60_000,
    })
  })

  it('falls back to both defaults when ignore is not 30 s below discard', () => {
    expect(resolveIdleThresholds({ ignoreMs: 5 * 60_000, discardMs: 5 * 60_000 })).toEqual({
      ignoreMs: 2 * 60_000,
      discardMs: 10 * 60_000,
    })
  })

  it('rejects a threshold the schema used to reject', () => {
    expect(() => resolveIdleThresholds({ ignoreMs: -1 })).toThrow(/ignoreMs/)
    expect(() => resolveIdleThresholds({ discardMs: 59_999 })).toThrow(/discardMs/)
    expect(() => resolveIdleThresholds({ ignoreMs: 1.5 })).toThrow(/ignoreMs/)
  })
})

describe('applyIdleSubtraction (S3-78 actions)', () => {
  const discarded = classifyIdle(12 * 60_000)
  const breaking = classifyIdle(5 * 60_000)

  it('discard subtracts the capped gap', () => {
    expect(applyIdleSubtraction(60_000, discarded, 'discard')).toBe(0) // floor at zero
    expect(applyIdleSubtraction(30 * 60_000, discarded, 'discard')).toBe(20 * 60_000)
  })

  it('assign keeps the time (the work DID happen on the task)', () => {
    expect(applyIdleSubtraction(30 * 60_000, discarded, 'assign')).toBe(30 * 60_000)
  })

  it('break keeps the time and never subtracts', () => {
    expect(applyIdleSubtraction(30 * 60_000, breaking, 'break')).toBe(30 * 60_000)
  })
})

describe('idle hardening (L8, spec 16/114 IDQ-001)', () => {
  it('ignore above discard falls back to the defaults, so 15 minutes discards', () => {
    const r = classifyIdle(15 * 60_000, { ignoreMs: 20 * 60_000, discardMs: 10 * 60_000 })
    expect(r.verdict).toBe('suggest-discard')
  })

  it('ignore and discard less than 30 seconds apart also fall back', () => {
    const r = classifyIdle(3 * 60_000, { ignoreMs: 60_000, discardMs: 80_000 })
    expect(r.verdict).toBe('suggest-break')
  })

  it('NaN and Infinity gaps never prompt and say why', () => {
    for (const gap of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(classifyIdle(gap)).toEqual({
        verdict: 'active',
        idleMs: 0,
        subtractMs: 0,
        suppressedBy: 'unknown-gap',
      })
    }
  })

  it('a valid custom order is kept', () => {
    const r = classifyIdle(5 * 60_000, { ignoreMs: 60_000, discardMs: 4 * 60_000 })
    expect(r.verdict).toBe('suggest-discard')
  })
})
