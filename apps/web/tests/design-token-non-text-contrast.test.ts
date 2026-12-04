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
 * Icon colours are not text, and 4.5:1 is not their bar: WCAG 1.4.11 asks for 3:1 against the
 * surface a meaningful graphic sits on. The status hues are aliased to mode-aware tokens for that
 * reason, and the aliasing is what this file locks - `text-cyan-500` measured 2.32:1 as an icon on
 * the atelier light page (/system-dynamics) because cyan had never been aliased.
 *
 * The utilities covered here are the ones actually used as a colour on an icon or a glyph in
 * `apps/web/src` and `apps/web/app`; a hue nobody paints does not need a token.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const css = [
  readFileSync(join(WEB, 'app/globals.css'), 'utf8'),
  readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8'),
].join('\n')
const blocks = parseCssCustomProperties(css)

const paletteSelector = (palette: string) =>
  palette === 'calm' ? [] : [`[data-theme='${palette}']`]
const lightVarsFor = (palette: string) =>
  collectVars(blocks, [':root', ...paletteSelector(palette)])

const WHITE: Rgb = { r: 255, g: 255, b: 255, a: 1 }

function resolve(name: string, vars: Record<string, string>): Rgb {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found`)
  const color = parseColor(raw, vars)
  if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
  return color
}

// blue-500 (3.73:1) and purple-500 were measured the same way on /causal and /model-inquiry and
// clear 3:1 as raw Tailwind steps, so they are deliberately left unaliased: a token that changes a
// passing colour is a visual change with no defect behind it.
const ICON_STEPS = ['cyan-300', 'cyan-400', 'cyan-500', 'sky-300', 'sky-400', 'sky-500'] as const

describe('icon colours clear 3:1 on light surfaces', () => {
  for (const palette of PALETTE_IDS) {
    const vars = lightVarsFor(palette)
    const surfaces: [string, Rgb][] = [
      ['white (panel)', WHITE],
      ['--n-50 (page bg)', resolve('--n-50', vars)],
      ['--n-100 (fill)', resolve('--n-100', vars)],
    ]
    it(`${palette}: every icon hue clears 3:1`, () => {
      for (const step of ICON_STEPS) {
        // The utility resolves through `@theme inline`, which is an at-rule rather than a block the
        // custom-property parser reads, so the target token is taken from the declaration and then
        // resolved: the wiring is checked as well as the value.
        const mapped = css.match(new RegExp(`--color-${step}:\\s*var\\(--([a-z0-9-]+)\\)`))
        expect(mapped, `--color-${step} is not mapped to a token`).not.toBeNull()
        const fg = resolve(`--${mapped![1]}`, vars)
        for (const [name, bg] of surfaces) {
          const ratio = contrastRatio(fg, bg)
          expect(
            ratio,
            `light ${palette} text-${step} (--${mapped![1]}) on ${name} = ${ratio.toFixed(2)}:1`,
          ).toBeGreaterThanOrEqual(3)
        }
      }
    })
  }
})
