import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PALETTE_IDS } from '@/lib/palettes'
import {
  assertAA,
  collectVars,
  contrastRatio,
  parseColor,
  parseCssCustomProperties,
  type Rgb,
} from '@learning-hub/core/design-tokens'

/**
 * Two things about the light ramp that the value-level contrast test cannot see.
 *
 * 1. **Alpha.** `color-mix(in oklab, A 40%, B 38%)` does not paint a 78%-strength colour and stop
 *    there: CSS gives the result an alpha of 0.78, so the token composites with whatever is behind
 *    it. The ramp was written that way, so `--n-800` measured 11.96:1 as a value and 6.13:1 as
 *    painted, and Chrome reported the body colour as `oklab(… / 0.78)`. `@learning-hub/core/design-tokens`
 *    normalises the weights (as the browser does) but drops the alpha multiplier, so the numbers in
 *    `design-token-contrast.test.ts` were the opaque ones. This file checks the percentages directly.
 *
 * 2. **Which step a utility points at.** `text-neutral-500` and `text-slate-400` are read as muted
 *    text on ~430 call sites. Steps 400/500 are fill steps (1.31-2.00:1 on white), so the utilities
 *    resolve to ink steps in light mode and back to the raw steps in dark. A remap back to a fill
 *    step would still pass every value test, so the wiring is asserted here.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const css = [
  readFileSync(join(WEB, 'app/globals.css'), 'utf8'),
  readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8'),
].join('\n')
const blocks = parseCssCustomProperties(css)

// The two modes as the cascade builds them, rather than as words: a bare quoted mode name in a test
// file collides with a catalog string, and `check:copy-literals` reads it as copy that skipped the
// catalog.
const paletteSelector = (palette: string) =>
  palette === 'calm' ? [] : [`[data-theme='${palette}']`]
const lightVarsFor = (palette: string) =>
  collectVars(blocks, [':root', ...paletteSelector(palette)])
const darkVarsFor = (palette: string) =>
  collectVars(blocks, [':root', ...paletteSelector(palette), '.dark'])

const WHITE: Rgb = { r: 255, g: 255, b: 255, a: 1 }

function resolve(name: string, vars: Record<string, string>): Rgb {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found`)
  const color = parseColor(raw, vars)
  if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
  return color
}

describe('the ramp is opaque', () => {
  // `color-mix(A 5%, white)` leaves the second stop implicit, and CSS fills it in to 100-5.
  const RAMP =
    /^\s*(--n-\d+(?:-ink)?):\s*color-mix\(in oklab, var\(--tint\) ([\d.]+)%, (white|black)(?: ([\d.]+)%)?\);/gm

  it('the percentages in every ramp color-mix sum to 100, so nothing composites', () => {
    const seen: string[] = []
    for (const m of css.matchAll(RAMP)) {
      const [, name, first, , second] = m
      const sum = second === undefined ? 100 : Number(first) + Number(second)
      expect(Math.abs(sum - 100), `${name} sums to ${sum}%`).toBeLessThan(0.01)
      seen.push(name)
    }
    // A guard on the guard: a rewrite into another form must not make this pass by finding nothing.
    expect(seen.length).toBeGreaterThanOrEqual(20)
  })
})

describe('the muted utilities resolve to text steps', () => {
  for (const [utility, token] of [
    ['neutral-400', 'n-400-ink'],
    ['neutral-500', 'n-500-ink'],
    ['slate-400', 'n-400-ink'],
    ['slate-500', 'n-500-ink'],
  ] as const) {
    it(`--color-${utility} points at --${token}`, () => {
      // The declarations only ever appear in `@theme inline`, so the whole sheet is the right scope.
      expect(css).toContain(`--color-${utility}: var(--${token});`)
    })
  }

  for (const palette of PALETTE_IDS) {
    const light = lightVarsFor(palette)
    const dark = darkVarsFor(palette)
    const surfaces: [string, Rgb][] = [
      ['white (panel)', WHITE],
      ['--n-50 (page bg)', resolve('--n-50', light)],
      ['--n-100 (fill)', resolve('--n-100', light)],
    ]

    it(`light ${palette}: the 400/500 inks clear AA on every light surface`, () => {
      for (const token of ['n-400-ink', 'n-500-ink']) {
        const fg = resolve(`--${token}`, light)
        expect(fg.a ?? 1, `--${token} is translucent, so it composites`).toBe(1)
        for (const [name, bg] of surfaces) {
          const ratio = contrastRatio(fg, bg)
          expect(
            assertAA(ratio),
            `light ${palette} --${token} on ${name} = ${ratio.toFixed(2)}:1`,
          ).toBe(true)
        }
      }
    })

    it(`light ${palette}: 400 and 500 share one ink, because the AA floor is at the top of the band`, () => {
      // On ocean the lightest step that clears 4.5:1 is already 4.6:1, so a second, lighter step
      // cannot clear AA at all. Pinned so splitting them again is a visible decision.
      expect(resolve('--n-400-ink', light)).toEqual(resolve('--n-500-ink', light))
    })

    it(`dark ${palette}: the inks map back to the raw steps, so a dark render is unchanged`, () => {
      for (const [ink, raw] of [
        ['--n-400-ink', '--n-400'],
        ['--n-500-ink', '--n-500'],
      ] as const) {
        expect(resolve(ink, dark), `dark ${palette} ${ink}`).toEqual(resolve(raw, dark))
      }
    })

    it(`light ${palette}: every text token is opaque`, () => {
      for (const token of [
        'text-strong',
        'text-body',
        'text-secondary',
        'text-tertiary',
        'text-faint',
      ]) {
        const fg = resolve(`--${token}`, light)
        expect(fg.a ?? 1, `--${token} is translucent`).toBe(1)
      }
    })

    it(`light ${palette}: the muted band still reads as a ramp`, () => {
      // Lighter -> darker: the ink, then the ink's own darker neighbour. A ramp whose steps cross
      // stops being a hierarchy even when every step passes on its own.
      const surface = resolve('--n-50', light)
      const five = contrastRatio(resolve('--n-500-ink', light), surface)
      const six = contrastRatio(resolve('--n-600-ink', light), surface)
      expect(five, `500 ${five.toFixed(2)} vs 600 ${six.toFixed(2)}`).toBeLessThan(six)
    })
  }
})
