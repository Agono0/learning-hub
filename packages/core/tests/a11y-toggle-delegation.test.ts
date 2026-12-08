/**
 * The appearance engine asks the accessibility toggle resolver for its answer.
 *
 * Before this, "explicit value, then the OS signal, then the default" was written twice in core: once
 * in `a11y/settings.ts` (spec 16.01 A11-002, A11-004) with no caller, and once in
 * `settings/appearance.ts`, which is the copy the app actually ran. Two copies of one rule is how the
 * two id vocabularies drifted apart, so the engine now delegates the order and keeps only the words.
 *
 * These cases pin the answers the engine gave before the delegation, so the wiring cannot move a
 * setting people already have. The last case pins the delegation itself: the same inputs through
 * `resolveToggle` have to give the same answer, or the engine is still deciding on its own.
 */
import { describe, expect, it } from 'vitest'
import {
  NO_OS_PREFERENCES,
  resolveCaptions,
  resolveIncreasedContrast,
  resolveMotion,
  resolveSrHints,
} from '../src/settings/appearance'
import { TOGGLE_SPECS, resolveToggle } from '../src/a11y/settings'

const OS_ASKS = { ...NO_OS_PREFERENCES, prefersReducedMotion: true, prefersMoreContrast: true }
const OS_ALLOWS = NO_OS_PREFERENCES

describe('the appearance engine keeps the answers it gave before the delegation', () => {
  it('motion: an explicit word wins, "system" follows the OS, and nothing said means allow', () => {
    expect(resolveMotion('reduce', OS_ALLOWS)).toEqual({ reduce: true, suppressLargeMotion: true })
    expect(resolveMotion('allow', OS_ASKS)).toEqual({ reduce: false, suppressLargeMotion: true })
    expect(resolveMotion('system', OS_ASKS)).toEqual({ reduce: true, suppressLargeMotion: true })
    expect(resolveMotion('system', OS_ALLOWS)).toEqual({
      reduce: false,
      suppressLargeMotion: false,
    })
    expect(resolveMotion(undefined, OS_ALLOWS)).toEqual({
      reduce: false,
      suppressLargeMotion: false,
    })
    expect(resolveMotion('nonsense', OS_ASKS)).toEqual({ reduce: true, suppressLargeMotion: true })
  })

  it('contrast: an explicit word wins, "system" follows the OS, and nothing said means off', () => {
    expect(resolveIncreasedContrast('on', OS_ALLOWS)).toBe(true)
    expect(resolveIncreasedContrast('off', OS_ASKS)).toBe(false)
    expect(resolveIncreasedContrast('system', OS_ASKS)).toBe(true)
    expect(resolveIncreasedContrast('system', OS_ALLOWS)).toBe(false)
    expect(resolveIncreasedContrast(undefined, OS_ALLOWS)).toBe(false)
  })

  it('captions: on, off, and no default from a system state that has nothing to read', () => {
    expect(resolveCaptions('on')).toBe(true)
    expect(resolveCaptions('off')).toBe(false)
    expect(resolveCaptions('system')).toBe(false)
    expect(resolveCaptions(undefined)).toBe(false)
  })

  it('screen-reader hints: on unless the reader turned them off', () => {
    expect(resolveSrHints(undefined)).toBe(true)
    expect(resolveSrHints(true)).toBe(true)
    expect(resolveSrHints('on')).toBe(true)
    expect(resolveSrHints(false)).toBe(false)
    expect(resolveSrHints('off')).toBe(false)
    expect(resolveSrHints('nonsense')).toBe(true)
  })
})

describe('the order comes from the resolver, not from this engine', () => {
  it('agrees with resolveToggle for every combination the engine is asked about', () => {
    const spec = TOGGLE_SPECS.find((s) => s.id === 'motion')
    if (spec === undefined) throw new Error('motion toggle missing from the catalog')
    // The engine passes its own default; the order and the precedence are the resolver's.
    const shared = { ...spec, fallback: false }
    for (const os of [OS_ASKS, OS_ALLOWS])
      for (const stored of [true, false, null] as const)
        expect(
          resolveMotion(stored === true ? 'reduce' : stored === false ? 'allow' : 'system', os),
        ).toEqual({
          reduce: resolveToggle({
            spec: shared,
            stored,
            signal: os.prefersReducedMotion,
            platform: 'web',
          }).value,
          suppressLargeMotion:
            resolveToggle({
              spec: shared,
              stored,
              signal: os.prefersReducedMotion,
              platform: 'web',
            }).value || os.prefersReducedMotion,
        })
  })
})
