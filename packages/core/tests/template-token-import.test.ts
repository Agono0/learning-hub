/**
 * VTB-120 rule 9: import a community design tokens file; supported types become tokens and
 * unsupported ones are listed and skipped, never guessed.
 */
import { describe, expect, it } from 'vitest'
import { importDesignTokens } from '../src/template-doc/tokens-import'

const file = {
  color: {
    $type: 'color',
    accent: { $value: '#3b82f6' },
    muted: { $value: { colorSpace: 'srgb', components: [0.2, 0.2, 0.2] } },
    broken: { $value: { colorSpace: 'srgb' } },
  },
  space: {
    $type: 'dimension',
    sm: { $value: { value: 4, unit: 'px' } },
    md: { $value: { value: 1, unit: 'rem' } },
  },
  font: {
    $type: 'fontFamily',
    body: { $value: ['Inter', 'Noto Sans Arabic'] },
  },
  weight: { $type: 'fontWeight', bold: { $value: 700 } },
  motion: { $type: 'cubicBezier', enter: { $value: [0.2, 0, 0, 1] } },
  alias: { $type: 'color', brand: { $value: { $ref: 'color.accent' } } },
  loop: { $type: 'color', a: { $value: { $ref: 'loop.b' } }, b: { $value: { $ref: 'loop.a' } } },
  gradient: { $type: 'gradient', hero: { $value: [{ color: '#fff', position: 0 }] } },
}

describe('importDesignTokens (VTB-120 rule 9)', () => {
  it('imports the supported types as CSS text', () => {
    const r = importDesignTokens(file)
    expect(r.tokens['color.accent']).toBe('#3b82f6')
    expect(r.tokens['color.muted']).toBe('rgb(51 51 51)')
    expect(r.tokens['space.sm']).toBe('4px')
    expect(r.tokens['space.md']).toBe('1rem')
    expect(r.tokens['font.body']).toBe('Inter, "Noto Sans Arabic"')
    expect(r.tokens['weight.bold']).toBe('700')
    expect(r.tokens['motion.enter']).toBe('cubic-bezier(0.2, 0, 0, 1)')
  })

  it('resolves aliases and skips the ones that dangle or loop', () => {
    const r = importDesignTokens(file)
    expect(r.tokens['alias.brand']).toBe('#3b82f6')
    expect(
      r.skipped
        .filter((s) => s.reason === 'alias-cycle')
        .map((s) => s.path)
        .sort(),
    ).toEqual(['loop.a', 'loop.b'])
    expect(r.skipped.some((s) => s.reason === 'alias-missing')).toBe(false)
  })

  it('lists every unsupported type instead of guessing', () => {
    const r = importDesignTokens(file)
    const unsupported = r.skipped.filter((s) => s.reason === 'unsupported-type')
    expect(unsupported.map((s) => s.path)).toEqual(['gradient.hero'])
    expect(unsupported[0].type).toBe('gradient')
    expect(r.tokens['gradient.hero']).toBeUndefined()
  })

  it('never throws on junk input', () => {
    expect(importDesignTokens(null)).toEqual({ tokens: {}, skipped: [] })
    expect(importDesignTokens('nope')).toEqual({ tokens: {}, skipped: [] })
    const bad = importDesignTokens({ x: { $type: 'color', y: { $value: { colorSpace: 'srgb' } } } })
    expect(bad.tokens).toEqual({})
    expect(bad.skipped[0].reason).toBe('bad-value')
  })
})
