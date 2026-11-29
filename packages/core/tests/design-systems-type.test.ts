/**
 * Type and font registry tests (spec MKT-004, MKT-104).
 */
import { describe, expect, it } from 'vitest'
import {
  ARABIC_FONT_KEYS,
  FONT_KEYS,
  FONT_LICENSE_ALLOWLIST,
  FONT_PAIRINGS,
  FONT_REGISTRY,
  FONT_WEIGHTS,
  LATIN_FONT_KEYS,
  fontCssVar,
  fontPairing,
  fontSpec,
  isFontKey,
  pairingWeights,
} from '../src/fonts'
import { headingSizes, typeTokens } from '../src/design-systems'

describe('font registry', () => {
  it('ships only allowlisted licenses', () => {
    for (const font of FONT_REGISTRY) {
      expect(FONT_LICENSE_ALLOWLIST).toContain(font.license)
    }
  })

  it('gives every face a CSS variable and a non-empty weight set', () => {
    for (const font of FONT_REGISTRY) {
      expect(font.cssVar).toMatch(/^var\(--font-[a-z-]+\)$/)
      expect(font.weights.length).toBeGreaterThan(0)
      for (const weight of font.weights) expect(FONT_WEIGHTS).toContain(weight)
    }
  })

  it('never allows a weight outside the four bundled ones', () => {
    expect(FONT_WEIGHTS).toEqual([400, 500, 600, 700])
  })

  it('pairs every Latin face with an Arabic counterpart', () => {
    for (const font of FONT_REGISTRY.filter((entry) => entry.script === 'latin')) {
      expect(font.arabicCounterpart, font.key).not.toBeNull()
      expect(ARABIC_FONT_KEYS).toContain(font.arabicCounterpart!)
    }
  })

  it('resolves keys and rejects unknown ones', () => {
    expect(isFontKey('serif')).toBe(true)
    expect(isFontKey('comic')).toBe(false)
    expect(fontCssVar('serif')).toBe('var(--font-serif)')
    expect(fontCssVar('comic')).toBeUndefined()
    expect(fontSpec('arabic-naskh')?.script).toBe('arabic')
    expect(FONT_KEYS).toContain('mono')
    expect(LATIN_FONT_KEYS).not.toContain('arabic-naskh')
  })

  it('gives every pairing an Arabic face for display and body', () => {
    for (const pairing of FONT_PAIRINGS) {
      expect(ARABIC_FONT_KEYS).toContain(pairing.arabicDisplay)
      expect(ARABIC_FONT_KEYS).toContain(pairing.arabicBody)
      expect(LATIN_FONT_KEYS).toContain(pairing.display)
      expect(LATIN_FONT_KEYS).toContain(pairing.body)
    }
    expect(fontPairing('editorial')?.display).toBe('serif')
    expect(fontPairing('nope')).toBeUndefined()
  })

  it('lists only the weights a pairing needs', () => {
    const weights = pairingWeights(FONT_PAIRINGS[0])
    expect(weights.length).toBeGreaterThan(0)
    for (const entry of weights) {
      expect(fontSpec(entry.key)?.weights).toContain(entry.weight)
    }
  })
})

describe('type tokens', () => {
  const choices = {
    display: 'serif',
    body: 'sans',
    mono: 'mono',
    arabicDisplay: 'arabic-naskh',
    arabicBody: 'arabic-sans',
    scale: 1.25 as const,
    bodySize: 16,
  }

  it('emits font references, never family strings or URLs', () => {
    const tokens = typeTokens(choices)
    for (const name of [
      '--theme-display',
      '--theme-font-body',
      '--theme-font-mono',
      '--theme-font-arabic',
    ]) {
      expect(tokens[name]).toMatch(/^var\(--font-[a-z-]+\)$/)
      expect(tokens[name]).not.toMatch(/http|url\(|fonts\.googleapis/)
    }
  })

  it('computes heading sizes from the body size and the scale', () => {
    expect(headingSizes(16, 1.25)).toEqual([39, 31, 25, 20])
    expect(headingSizes(18, 1.125)).toEqual([29, 26, 23, 20])
    const tokens = typeTokens(choices)
    expect(tokens['--theme-h1-size']).toBe(`${headingSizes(16, 1.25)[0]}px`)
  })

  it('falls back to the default face for an unknown key instead of throwing', () => {
    const tokens = typeTokens({ ...choices, display: 'gone' })
    expect(tokens['--theme-display']).toBe('var(--font-heading)')
  })

  it('keeps the Arabic body face even when the body face is Latin', () => {
    const tokens = typeTokens(choices)
    expect(tokens['--theme-font-arabic']).toBe('var(--font-arabic-sans)')
  })
})
