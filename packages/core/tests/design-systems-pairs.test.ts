/**
 * Contrast pair table and gate tests (spec MKT-102).
 *
 * Two locks: the table must match what `globals.css` already ships for all seven
 * palettes in both modes (so the gate can never be stricter than the app), and
 * the gate must actually block a design that fails.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectVars, parseColor, parseCssCustomProperties } from '../src/design-tokens'
import {
  CONTRAST_PAIRS,
  toHex,
  REQUIRED_PAIRS,
  SURFACE_TOKENS,
  contrastReport,
  describeFailure,
  formatRatio,
  resolveColorRef,
  worstFirst,
  type ColorRef,
} from '../src/design-systems'
import { BUILTIN_DESIGNS } from '../src/design-systems'
import { deriveTokens } from '../src/design-systems'

const here = dirname(fileURLToPath(import.meta.url))
// globals.css @imports the generated theme-palettes.css on its first line, so the palette tokens
// live there; reading both in import order is the cascade the app sees.
const css =
  readFileSync(resolve(here, '../../../apps/web/app/theme-palettes.css'), 'utf8') +
  readFileSync(resolve(here, '../../../apps/web/app/globals.css'), 'utf8')
const blocks = parseCssCustomProperties(css)
const PALETTES = ['atelier', 'calm', 'forest', 'ocean', 'sunset', 'blossom', 'midnight'] as const

/** Resolve a palette + mode from the stylesheet into concrete hex tokens. */
function paletteTokens(palette: string, mode: 'light' | 'dark'): Record<string, string> {
  const selectors = [':root']
  if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
  if (mode === 'dark') selectors.push('.dark')
  const vars = collectVars(blocks, selectors)
  const out: Record<string, string> = {}
  for (const [name, raw] of Object.entries(vars)) {
    const rgb = parseColor(raw, vars)
    if (rgb) out[name] = toHex(rgb)
  }
  return out
}

describe('the table', () => {
  it('has unique ids and both tiers', () => {
    const ids = CONTRAST_PAIRS.map((pair) => pair.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(CONTRAST_PAIRS.some((pair) => pair.tier === 'required')).toBe(true)
    expect(CONTRAST_PAIRS.some((pair) => pair.tier === 'advisory')).toBe(true)
  })

  it('uses only thresholds WCAG defines', () => {
    for (const pair of CONTRAST_PAIRS) {
      expect([3, 4.5]).toContain(pair.min)
      if (pair.kind === 'body-text') expect(pair.min).toBe(4.5)
    }
  })

  it('maps every surface role in both modes', () => {
    for (const mode of ['light', 'dark'] as const) {
      for (const role of Object.keys(SURFACE_TOKENS[mode])) {
        expect(SURFACE_TOKENS[mode][role as keyof (typeof SURFACE_TOKENS)['light']]).toMatch(/^--/)
      }
    }
  })

  it('resolves literal, token and role references', () => {
    const tokens = { '--text-strong': '#111111', '--n-50': '#ffffff' }
    const literal: ColorRef = { literal: '#000000' }
    const token: ColorRef = { token: '--text-strong' }
    const role: ColorRef = { role: 'page' }
    expect(resolveColorRef(literal, tokens, 'light')).toBe('#000000')
    expect(resolveColorRef(token, tokens, 'light')).toBe('#111111')
    expect(resolveColorRef(role, tokens, 'light')).toBe('#ffffff')
  })
})

describe('the gate against the shipped palettes', () => {
  it('passes every required pair for all seven palettes in both modes', () => {
    const failures: string[] = []
    for (const palette of PALETTES) {
      for (const mode of ['light', 'dark'] as const) {
        const report = contrastReport(paletteTokens(palette, mode), mode)
        for (const failure of report.failures) {
          failures.push(`${palette}/${mode} ${describeFailure(failure)}`)
        }
      }
    }
    expect(failures).toEqual([])
  })

  it('keeps advisory pairs separate from the gate', () => {
    const report = contrastReport(paletteTokens('calm', 'light'), 'light')
    // Borders are advisory today: reported, never blocking.
    expect(report.advisories.length).toBeGreaterThan(0)
    expect(report.pass).toBe(true)
  })

  it('passes for every built-in design after auto-fix', () => {
    for (const design of BUILTIN_DESIGNS) {
      for (const mode of ['light', 'dark'] as const) {
        const tokens = deriveTokens(design, mode)
        const fixed = contrastReport(tokens, mode)
        // The built-ins carry exact overrides, so the derived map must already
        // be legal without the auto-fix: this is the no-regression lock.
        expect(fixed.failures.map(describeFailure), `${design.id}/${mode}`).toEqual([])
      }
    }
  })
})

describe('the gate as a gate', () => {
  const base = deriveTokens(BUILTIN_DESIGNS[0], 'light')

  it('blocks a design whose text is too light', () => {
    const broken = { ...base, '--text-faint': '#f8f8f8' }
    const report = contrastReport(broken, 'light')
    expect(report.pass).toBe(false)
    expect(report.failures.some((failure) => failure.pair.id.includes('text-faint'))).toBe(true)
  })

  it('treats a missing token as a failure, not a pass', () => {
    const missing = { ...base }
    delete missing['--text-body']
    const report = contrastReport(missing, 'light')
    expect(report.pass).toBe(false)
  })

  it('measures a translucent token composited over its surface', () => {
    const withSoft = { ...base, '--danger-soft': 'rgb(225 29 72 / 0.15)' }
    const report = contrastReport(withSoft, 'light')
    const pair = report.results.find((entry) => entry.pair.id === 'text-strong-on-danger-soft')
    expect(pair).toBeDefined()
    expect(pair!.ratio).toBeGreaterThan(1)
  })

  it('sorts worst first', () => {
    const report = contrastReport({ ...base, '--text-faint': '#eeeeee' }, 'light')
    const sorted = worstFirst(report.results)
    const firstFailing = sorted.findIndex((entry) => !entry.pass)
    expect(firstFailing).toBe(0)
    const ratios = sorted.filter((entry) => !entry.pass).map((entry) => entry.ratio)
    expect([...ratios].sort((a, b) => a - b)).toEqual(ratios)
  })

  it('formats a failure in the words the panel shows', () => {
    expect(formatRatio(4.5312)).toBe('4.53:1')
    const report = contrastReport({ ...base, '--text-faint': '#f0f0f0' }, 'light')
    expect(describeFailure(report.failures[0])).toMatch(/^\S+ \d+\.\d{2}:1 \(needs \d+(\.\d)?:1\)$/)
  })

  it('requires every pair in the table to be exercised by the fixtures', () => {
    const report = contrastReport(base, 'light')
    expect(report.results.length).toBe(CONTRAST_PAIRS.length)
    expect(REQUIRED_PAIRS.length).toBeLessThan(CONTRAST_PAIRS.length)
  })
})
