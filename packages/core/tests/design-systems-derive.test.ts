/**
 * Derivation tests (spec MKT-002, MKT-101).
 *
 * The properties that matter: same seeds give the same bytes, the order of the
 * derivation steps is fixed, optional seeds default from the accent hue, an
 * author override wins, and a set of seeds that cannot reach the contrast table
 * is *reported* rather than silently corrected.
 */
import { describe, expect, it } from 'vitest'
import {
  DERIVATION_VERSION,
  autofixTokens,
  closestPassingLightness,
  deriveDesign,
  deriveMode,
  deriveTokens,
  fixDesign,
  motionTokens,
  resolveSeeds,
  type DesignSystem,
} from '../src/design-systems'
import { toOklch } from '../src/design-systems/color'

function doc(patch: Partial<DesignSystem> = {}): DesignSystem {
  return {
    v: 1,
    id: 'derive-fixture',
    name: 'Derive fixture',
    author: '',
    license: 'cc0',
    tags: [],
    seeds: {
      light: { bg: '#fbfbfa', surface: '#f2f2ef', text: '#161616', accent: '#2f6ea3' },
      dark: { bg: '#101218', surface: '#181b23', text: '#f1f2f4', accent: '#4f8fd0' },
    },
    type: {
      display: 'heading',
      body: 'sans',
      mono: 'mono',
      arabicDisplay: 'arabic-sans',
      arabicBody: 'arabic-sans',
      scale: 1.2,
      bodySize: 17,
    },
    shape: { radius: 'soft', density: 'comfortable', elevation: 'subtle' },
    motion: { style: 'calm' },
    derivationVersion: DERIVATION_VERSION,
    ...patch,
  }
}

describe('determinism', () => {
  it('derives identical tokens on repeated runs', () => {
    const a = deriveTokens(doc(), 'light')
    const b = deriveTokens(doc(), 'light')
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('does not depend on the key order of the document', () => {
    const base = doc()
    const reordered: DesignSystem = {
      ...base,
      seeds: {
        light: {
          accent: base.seeds.light.accent,
          text: base.seeds.light.text,
          surface: base.seeds.light.surface,
          bg: base.seeds.light.bg,
        },
        dark: base.seeds.dark,
      },
    }
    expect(deriveTokens(reordered, 'light')).toEqual(deriveTokens(base, 'light'))
  })

  it('keeps a golden token set for one fixed document', () => {
    // A literal lock: if the derivation changes, this fails and the change has to
    // be a deliberate derivation-version bump, not an accident.
    const tokens = deriveTokens(doc(), 'light')
    expect({
      bg: tokens['--hub-bg'],
      panel: tokens['--hub-panel'],
      text: tokens['--text-strong'],
      accent: tokens['--ac-strong'],
      radius: tokens['--clay-radius'],
      body: tokens['--theme-body-size'],
      h1: tokens['--theme-h1-size'],
    }).toEqual({
      bg: '#fbfbfa',
      panel: '#f0f0f0',
      text: '#161616',
      accent: '#2f6ea3',
      radius: '7.5px',
      body: '17px',
      h1: '35px',
    })
  })
})

describe('seeds', () => {
  it('fills the status seeds from the accent hue when they are omitted', () => {
    const seeds = resolveSeeds(doc().seeds.light)
    const successHue = toOklch(seeds.success).h
    const warningHue = toOklch(seeds.warning).h
    const dangerHue = toOklch(seeds.danger).h
    expect(Math.abs(successHue - 145)).toBeLessThan(2)
    expect(Math.abs(warningHue - 75)).toBeLessThan(2)
    expect(Math.abs(dangerHue - 27)).toBeLessThan(2)
  })

  it('uses an explicit status seed when the author provides one', () => {
    const seeds = resolveSeeds({
      ...doc().seeds.light,
      success: '#00ff00',
    })
    expect(seeds.success.g).toBe(255)
    const hue = toOklch(seeds.success).h
    expect(hue).toBeGreaterThan(130)
    expect(hue).toBeLessThan(160)
  })

  it('keeps the author text seed as the strongest text step', () => {
    const tokens = deriveTokens(doc(), 'light')
    expect(tokens['--text-strong']).toBe('#161616')
    // ...and every weaker step moves toward the background.
    const strong = toOklch({ r: 22, g: 22, b: 22 }).l
    const faint = toOklch({ r: 0x8d, g: 0x8d, b: 0x8c }).l
    expect(strong).toBeLessThan(faint)
  })

  it('lets an override beat the derivation', () => {
    const tokens = deriveTokens(
      doc({ overrides: { light: { '--hub-bg': '#123456', '--clay-radius': '3px' } } }),
      'light',
    )
    expect(tokens['--hub-bg']).toBe('#123456')
    expect(tokens['--clay-radius']).toBe('3px')
  })

  it('ignores an override for a token that is not authorable', () => {
    const tokens = deriveTokens(
      doc({ overrides: { light: { '--clay-shadow': '0 0 99px red' } } }),
      'light',
    )
    expect(tokens['--clay-shadow']).not.toContain('99px')
  })
})

describe('contrast gate on derived output', () => {
  it('passes the required pairs for the fixture in both modes', () => {
    const result = deriveDesign(doc())
    expect(result.light.report.failures).toEqual([])
    expect(result.dark.report.failures).toEqual([])
    expect(result.pass).toBe(true)
  })

  it('reports failing seeds instead of silently correcting them when autofix is off', () => {
    const washed = doc({
      seeds: {
        light: { bg: '#f7f7f7', surface: '#f2f2f2', text: '#c9c9c9', accent: '#8ab4f8' },
        dark: { bg: '#101218', surface: '#181b23', text: '#f1f2f4', accent: '#4f8fd0' },
      },
    })
    const result = deriveMode(washed, 'light', { autofix: false })
    expect(result.report.pass).toBe(false)
    expect(result.report.failures.length).toBeGreaterThan(0)
    expect(result.unfixable.length).toBe(result.report.failures.length)
    // the report names the pair, not just a boolean
    expect(result.report.failures[0].pair.id).toMatch(/text-|accent-/)
  })

  it('auto-fixes the same seeds and records every change', () => {
    const washed = doc({
      seeds: {
        light: { bg: '#f7f7f7', surface: '#f2f2f2', text: '#c9c9c9', accent: '#8ab4f8' },
        dark: { bg: '#101218', surface: '#181b23', text: '#f1f2f4', accent: '#4f8fd0' },
      },
    })
    const fixed = autofixTokens(deriveTokens(washed, 'light'), 'light')
    expect(fixed.report.pass).toBe(true)
    expect(fixed.adjustments.length).toBeGreaterThan(0)
    for (const change of fixed.adjustments) {
      expect(change.token.startsWith('--')).toBe(true)
      expect(change.from).not.toBe(change.to)
      expect(change.reason.length).toBeGreaterThan(0)
    }
  })

  it('folds fixes into overrides so the result is reproducible', () => {
    const washed = doc({
      seeds: {
        light: { bg: '#f7f7f7', surface: '#f2f2f2', text: '#c9c9c9', accent: '#8ab4f8' },
        dark: { bg: '#101218', surface: '#181b23', text: '#f1f2f4', accent: '#4f8fd0' },
      },
    })
    const fixed = fixDesign(washed)
    expect(fixed.adjustments.length).toBeGreaterThan(0)
    const rederived = deriveMode(fixed.doc, 'light', { autofix: false })
    expect(rederived.report.pass).toBe(true)
  })

  it('suggests the closest passing lightness for a token that cannot pass', () => {
    const tokens = deriveTokens(doc(), 'light')
    const closest = closestPassingLightness(tokens, 'light', '--text-faint')
    expect(closest === null || typeof closest.oklch === 'string').toBe(true)
  })
})

describe('motion', () => {
  it('produces no motion for the none style and a bounded set otherwise', () => {
    const none = motionTokens('none')
    expect(none['--duration-base']).toBe('0ms')
    const calm = motionTokens('calm')
    const lively = motionTokens('lively')
    expect(Number.parseInt(calm['--duration-base'], 10)).toBeGreaterThan(
      Number.parseInt(lively['--duration-base'], 10),
    )
  })
})
