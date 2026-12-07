import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  collectVars,
  contrastRatio,
  parseColor,
  parseCssCustomProperties,
  type Rgb,
} from '@learning-hub/core/design-tokens'

/**
 * Glass-surface contrast lock.
 *
 * Ag's request (Nov 2026) made every card a translucent pane over coloured 3D shapes. That is
 * the riskiest legibility change in the app: text now sits on a blurred composite of pane and
 * shape instead of a known solid colour. This test composites exactly what the browser paints —
 * page background, then the shape colour, then the pane — for every palette in both modes, and
 * fails if any text token drops below WCAG AA on it.
 *
 * The alphas are read out of globals.css rather than hardcoded, so lowering `--glass-bg`'s
 * opacity (the tempting way to make glass "more glassy") fails here instead of shipping text
 * nobody can read. `--glass-bg-strong` is the worst case: it is what the fallbacks
 * (no backdrop-filter, reduce-transparency, print) paint.
 *
 * Node-only (fs). CI runs it.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
// The palette blocks live in the generated theme-palettes.css, not in globals.css.
const css = `${readFileSync(join(WEB, 'app/globals.css'), 'utf8')}\n${readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8')}`
const blocks = parseCssCustomProperties(css)

const PALETTES = ['atelier', 'calm', 'forest', 'ocean', 'sunset', 'blossom', 'midnight'] as const

function varsFor(palette: (typeof PALETTES)[number], mode: 'light' | 'dark') {
  const selectors = [':root']
  if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
  if (mode === 'dark') selectors.push('.dark')
  return collectVars(blocks, selectors)
}

function resolve(name: string, vars: Record<string, string>): Rgb {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found in globals.css`)
  const color = parseColor(raw, vars)
  if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
  return color
}

/** Source-composite in sRGB, which is what the browser paints for a stack of translucent layers. */
function over(color: Rgb, surface: Rgb): Rgb {
  const a = color.a ?? 1
  return {
    r: color.r * a + surface.r * (1 - a),
    g: color.g * a + surface.g * (1 - a),
    b: color.b * a + surface.b * (1 - a),
    a: 1,
  }
}

/**
 * Pull `--name: color-mix(in oklab, <base> <pct>%, transparent)` apart. `color-mix` with
 * `transparent` in premultiplied space is exactly "the base colour at that alpha", so the test
 * can build the same pixel without depending on a CSS parser.
 */
function glassLayer(name: string, vars: Record<string, string>): Rgb {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found in globals.css`)
  const match = raw.match(
    /color-mix\(in oklab,\s*(#[0-9a-fA-F]{6}|var\(--[a-z0-9-]+\))\s*(\d{1,3})%,\s*transparent\)/,
  )
  if (!match) throw new Error(`${name} is not the expected transparent color-mix: ${raw}`)
  const base = match[1].startsWith('var(')
    ? resolve(match[1].slice(4, -1), vars)
    : (parseColor(match[1], vars) as Rgb)
  return { ...base, a: Number(match[2]) / 100 }
}

const LIGHT_PAGE: Rgb = { r: 250, g: 250, b: 250, a: 1 } // bg-neutral-50, the light body background

/** Shape alphas as declared in the `--aura-*` tokens (light 82/66/60, dark 72/58/52). */
function auraLayers(vars: Record<string, string>): Rgb[] {
  const accent = resolve('--ac-mid', vars)
  const info = resolve('--status-info-strong', vars)
  const warning = resolve('--status-warning-strong', vars)
  const dark = (vars['--glass-bg'] ?? '').includes('--hub-panel')
  const alphas = dark ? [0.72, 0.58, 0.52] : [0.82, 0.66, 0.6]
  return [
    { ...accent, a: alphas[0] },
    { ...info, a: alphas[1] },
    { ...warning, a: alphas[2] },
  ]
}

const TEXT_TOKENS = ['--text-strong', '--text-body', '--text-secondary', '--text-tertiary'] as const

describe('glass panes stay readable over the ambient shapes', () => {
  for (const palette of PALETTES) {
    for (const mode of ['light', 'dark'] as const) {
      it(`${palette} ${mode}: text keeps AA on a pane over every shape colour`, () => {
        const vars = varsFor(palette, mode)
        const page = mode === 'dark' ? resolve('--hub-bg', vars) : LIGHT_PAGE
        const pane = glassLayer('--glass-bg-strong', vars)
        for (const shape of auraLayers(vars)) {
          // What a reader actually sees behind the glyphs: page, shape, then the pane.
          const painted = over(pane, over(shape, page))
          for (const token of TEXT_TOKENS) {
            const ratio = contrastRatio(resolve(token, vars), painted)
            expect(
              ratio,
              `${palette} ${mode} ${token} on glass = ${ratio.toFixed(2)}:1`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      })
    }
  }

  it('keeps the pane opaque enough to be worth measuring', () => {
    for (const palette of PALETTES) {
      for (const mode of ['light', 'dark'] as const) {
        const vars = varsFor(palette, mode)
        for (const name of ['--glass-bg', '--glass-bg-strong'] as const) {
          const alpha = glassLayer(name, vars).a ?? 1
          expect(alpha, `${palette} ${mode} ${name} alpha`).toBeGreaterThanOrEqual(0.55)
        }
      }
    }
  })
})

describe('glass fallbacks exist', () => {
  it('keeps a no-blur, reduce-transparency, forced-colors, e-ink and print path', () => {
    expect(css).toContain('@supports not ((backdrop-filter: blur(1px))')
    expect(css).toContain('@media (prefers-reduced-transparency: reduce)')
    expect(css).toContain('@media (forced-colors: active)')
    expect(css).toContain('html.theme-e-ink .panel')
    expect(css).toContain('@media print')
  })

  it('never animates the static aura layers (reduced-motion safe by construction)', () => {
    // The aura layers are static: a `@keyframes` or an `animation:` on them would need a
    // reduced-motion gate, and the simplest way to keep that promise is to have none. The slice
    // starts at the RULE, not at the first mention of the name: the glass field's comment above
    // names `.ambient-aura`, and starting there would have pulled the field's own keyframes in.
    const auraRules = css.slice(css.indexOf('.ambient-aura {'), css.indexOf('.card-aura svg'))
    expect(auraRules).not.toContain('animation')
    expect(auraRules).not.toContain('@keyframes')
  })

  it('gates the glass field behind prefers-reduced-motion', () => {
    // The field is animated on purpose (a still field gives the glass nothing to refract), so the
    // promise is not "no animation" but "the animation stops when the reader asks it to".
    const field = css.slice(css.indexOf('.glass-field {'), css.indexOf('.glass-panel {'))
    expect(field).toContain('@keyframes glass-field-drift')
    const gate = field.slice(field.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(gate).toContain('.glass-field__wash')
    expect(gate).toContain('animation: none')
  })
})

describe('panel-inset (nested rows and chips)', () => {
  const rule = /\.panel-inset\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''

  it('reuses the pane fill so the contrast lock above covers it', () => {
    expect(rule).toContain('var(--glass-bg)')
  })

  it('never blurs or casts a shadow (no glass on glass)', () => {
    expect(rule).not.toContain('backdrop-filter')
    expect(rule).not.toContain('box-shadow')
  })
})
