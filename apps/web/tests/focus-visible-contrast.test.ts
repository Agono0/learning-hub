import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PALETTE_IDS } from '@/lib/palettes'
import {
  collectVars,
  contrastRatio,
  parseColor,
  parseCssCustomProperties,
  type Rgb,
} from '@learning-hub/core/design-tokens'

/**
 * Focus visibility lock (WCAG 2.2 SC 1.4.11 non-text contrast, and 2.4.11 focus not obscured).
 *
 * `design-token-contrast.test.ts` covers text. A focus ring is not text: it must clear 3:1 against
 * the surface it is drawn on, and it must survive every palette and both modes. globals.css draws it
 * as `outline: var(--focus-ring-width) solid var(--ac-text)` with an offset, so the ring colour is
 * the accent text token and the surface is whatever the control sits on. This test resolves both the
 * way the cascade does and fails if any palette drops below 3:1.
 *
 * It also refuses a `:focus-visible` rule with no outline: removing the ring needs a replacement
 * indicator, and there is none in this app.
 */
const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const css = [
  readFileSync(join(WEB, 'app/globals.css'), 'utf8'),
  readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8'),
].join('\n')
const blocks = parseCssCustomProperties(css)
const PALETTES = PALETTE_IDS

function varsFor(palette: string, mode: 'light' | 'dark') {
  const selectors = [':root']
  if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
  if (mode === 'dark') selectors.push('.dark')
  return collectVars(blocks, selectors)
}

const WHITE: Rgb = { r: 255, g: 255, b: 255, a: 1 }

const resolve = (name: string, vars: Record<string, string>): Rgb => {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found in the theme css`)
  const color = parseColor(raw, vars)
  if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
  return color
}

describe('focus ring contrast (globals.css, both modes, every palette)', () => {
  it('the :focus-visible rule draws the ring from the shared tokens, not an ad-hoc colour', () => {
    const rule = css.slice(css.indexOf(':focus-visible'))
    expect(rule).toContain('outline: var(--focus-ring-width) solid var(--ac-text)')
    expect(rule).toContain('outline-offset: var(--focus-ring-offset)')
    // A focus rule that sets outline: none anywhere is the failure this test exists to catch.
    expect(/outline:\s*none/.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))).toBe(false)
  })

  it('the tokens the ring is drawn with are declared', () => {
    const root = varsFor('calm', 'light')
    expect(root['--focus-ring-width']).toBe('2px')
    expect(root['--focus-ring-offset']).toBe('2px')
  })

  it('increased-contrast mode strengthens the ring rather than dropping it', () => {
    const block = css.slice(css.indexOf("html[data-lh-contrast='more'] :focus-visible"))
    expect(block.slice(0, 200)).toMatch(/outline/)
  })

  for (const palette of PALETTES) {
    describe(`palette: ${palette}`, () => {
      it('light: the ring clears 3:1 on every light surface a control sits on', () => {
        const vars = varsFor(palette, 'light')
        const ring = resolve('--ac-text', vars)
        const surfaces: [string, Rgb][] = [
          ['white (panel)', WHITE],
          ['--n-50 (page bg)', resolve('--n-50', vars)],
          ['--n-100 (fill)', resolve('--n-100', vars)],
        ]
        for (const [name, bg] of surfaces) {
          const ratio = contrastRatio(ring, bg)
          expect(
            ratio,
            `light ${palette} ring on ${name} = ${ratio.toFixed(2)}:1`,
          ).toBeGreaterThanOrEqual(3)
        }
      })

      it('dark: the ring clears 3:1 on every --hub-* surface a control sits on', () => {
        const vars = varsFor(palette, 'dark')
        const ring = resolve('--ac-text', vars)
        for (const name of ['--hub-bg', '--hub-panel', '--hub-panel-2', '--hub-sunken'] as const) {
          const ratio = contrastRatio(ring, resolve(name, vars))
          expect(
            ratio,
            `dark ${palette} ring on ${name} = ${ratio.toFixed(2)}:1`,
          ).toBeGreaterThanOrEqual(3)
        }
      })
    })
  }
})
