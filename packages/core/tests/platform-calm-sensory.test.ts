/**
 * PLAT-1037 — calm sensory. The preference union, the storage key and the haptic vocabulary are
 * read from the shipped modules; the resolution rules are checked against them.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THEME_PREFERENCE,
  HAPTIC_INTENTS,
  THEME_STORAGE_KEY,
  firesHaptic,
  hapticHelperName,
  normalizeThemePreference,
  resolveIsDark,
} from '../src/platform-calm-sensory'

const theme = readFileSync(
  new URL('../../../apps/web/src/components/ThemeSync.tsx', import.meta.url),
  'utf8',
)
const haptics = readFileSync(
  new URL('../../../apps/web/src/platform/haptics.ts', import.meta.url),
  'utf8',
)

describe('the vocabulary is the shipped one', () => {
  it('storage key and preference union', () => {
    expect(theme).toContain(`export const THEME_STORAGE_KEY = '${THEME_STORAGE_KEY}'`)
    const union = /export type ThemePreference = ([^\n]+)/.exec(theme)?.[1] ?? ''
    for (const pref of ['dark', 'light', 'system', 'e-ink']) expect(union).toContain(`'${pref}'`)
  })

  it('the six haptic helpers exist under the names the vocabulary generates', () => {
    for (const intent of HAPTIC_INTENTS) {
      expect(haptics).toContain(`export function ${hapticHelperName(intent)}(`)
    }
    expect(HAPTIC_INTENTS).toHaveLength(6)
  })
})

describe('junk in storage normalizes to a valid preference (rule 1)', () => {
  it('keeps a known value and replaces anything else', () => {
    for (const pref of ['dark', 'light', 'system', 'e-ink'] as const) {
      expect(normalizeThemePreference(pref)).toBe(pref)
    }
    for (const junk of [null, undefined, '', 'DARK', 'sepia', '{}']) {
      expect(normalizeThemePreference(junk)).toBe(DEFAULT_THEME_PREFERENCE)
    }
  })

  it('the shipped normalizer does the same', () => {
    expect(theme).toContain(
      "if (raw === 'light' || raw === 'system' || raw === 'e-ink' || raw === 'schedule') return raw",
    )
    expect(theme).toContain("return 'dark'")
  })
})

describe('dark resolution is deterministic (rule 2)', () => {
  it('resolves every preference the same way twice', () => {
    for (const pref of ['dark', 'light', 'system', 'e-ink'] as const) {
      expect(resolveIsDark(pref, true)).toBe(resolveIsDark(pref, true))
    }
    expect(resolveIsDark('dark', false)).toBe(true)
    expect(resolveIsDark('light', true)).toBe(false)
    expect(resolveIsDark('e-ink', true)).toBe(false)
    expect(resolveIsDark('system', true)).toBe(true)
    expect(resolveIsDark('system', false)).toBe(false)
  })
})

describe('haptics degrade silently (rule 4)', () => {
  it('fires only when enabled and supported', () => {
    expect(firesHaptic(true, true)).toBe(true)
    expect(firesHaptic(true, false)).toBe(false)
    expect(firesHaptic(false, true)).toBe(false)
    expect(firesHaptic(false, false)).toBe(false)
  })

  it('the shipped helpers check support before vibrating', () => {
    expect(haptics).toContain("typeof navigator.vibrate === 'function'")
  })
})
