/**
 * Theme token resolution: every `--hub-*` the web app paints with is declared, and the
 * increased-contrast mode actually increases contrast.
 *
 * Eight alias tokens (`--hub-primary`, `--hub-primary-soft`, `--hub-accent`, `--hub-success`,
 * `--hub-warning`, `--hub-danger`, `--hub-surface`, `--hub-surface-hover`) were referenced by the
 * reciprocal-teaching, contrasting-cases, argumentation, anchored-instruction, epistemic-network,
 * counterfactual and threshold surfaces while globals.css declared none of them. A
 * `var(--token, #hex)` with no `--token` silently paints the hex, so those panels ignored the
 * palette and kept a light-mode blue in dark mode; a `dark:bg-(--hub-surface)` with no fallback
 * painted nothing at all, because an unresolvable var() in a colour slot is invalid at
 * computed-value time. Nothing failed, because nothing checked. This is the check.
 *
 * Node-only (fs), same shape as design-token-contrast.test.ts: it reads the CSS the app ships and
 * the source it ships it for. It is a guard against the class, not a lint of every hex.
 */
import { readFileSync, readdirSync } from 'node:fs'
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

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')

const globalsCss = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
const paletteCss = readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8')
const blocks = parseCssCustomProperties(`${globalsCss}\n${paletteCss}`)

/** Alias tokens this change introduced; each must answer in both modes. */
const ALIASES = [
  '--hub-primary',
  '--hub-primary-soft',
  '--hub-accent',
  '--hub-success',
  '--hub-warning',
  '--hub-danger',
  '--hub-surface',
  '--hub-surface-hover',
] as const

/** Every file under `dir` with one of the given extensions. */
function walk(dir: string, extensions: string[]): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path, extensions))
    else if (extensions.some((ext) => entry.name.endsWith(ext))) out.push(path)
  }
  return out
}

/** Every `--hub-*` name the app mentions, with one example site per name. */
function referencedHubTokens(): Map<string, string> {
  const seen = new Map<string, string>()
  const files = [
    ...walk(join(WEB, 'app'), ['.ts', '.tsx', '.css']),
    ...walk(join(WEB, 'src'), ['.ts', '.tsx', '.css']),
  ]
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/--hub-[a-z0-9-]+/g)) {
      if (!seen.has(match[0])) seen.set(match[0], file.slice(WEB.length + 1))
    }
  }
  return seen
}

const declared = new Set<string>()
for (const block of blocks) for (const name of Object.keys(block.decls)) declared.add(name)

const resolve = (name: string, vars: Record<string, string>): Rgb => {
  const raw = vars[name]
  if (raw === undefined) throw new Error(`token ${name} not found in the stylesheet`)
  const color = parseColor(raw, vars)
  if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
  return color
}

/** What gets painted when a token with alpha sits on a surface. */
function over(color: Rgb, surface: Rgb): Rgb {
  const a = color.a ?? 1
  return {
    r: color.r * a + surface.r * (1 - a),
    g: color.g * a + surface.g * (1 - a),
    b: color.b * a + surface.b * (1 - a),
    a: 1,
  }
}

describe('theme tokens resolve', () => {
  it('every --hub-* the web app paints with is declared in the stylesheet', () => {
    const missing = [...referencedHubTokens()]
      .filter(([name]) => !declared.has(name))
      .map(([name, site]) => `${name} (first seen in ${site})`)
    expect(
      missing,
      'these custom properties are referenced but never defined, so every use silently paints its inline fallback or nothing at all',
    ).toEqual([])
  })

  it('the alias tokens answer in both the light and the dark block', () => {
    const light = collectVars(blocks, [':root'])
    const dark = collectVars(blocks, [':root', '.dark'])
    for (const name of ALIASES) {
      expect(light[name], `${name} is not declared for light mode`).toBeTruthy()
      expect(dark[name], `${name} is not declared for dark mode`).toBeTruthy()
      // Same declaration text is fine (both modes can name `--ac-text`); the same PAINTED colour is
      // not: an alias that resolves identically in both modes is a light-mode colour sitting on ink.
      const lightRgb = resolve(name, light)
      const darkRgb = resolve(name, dark)
      const sameChannels = (['r', 'g', 'b'] as const).every(
        (channel) => Math.abs(lightRgb[channel] - darkRgb[channel]) < 2,
      )
      // A soft wash can keep its hue and change only its alpha, so the alpha counts as a mode answer.
      const samePaint = sameChannels && Math.abs((lightRgb.a ?? 1) - (darkRgb.a ?? 1)) < 0.02
      expect(samePaint, `${name} paints the same colour in both modes`).toBe(false)
    }
  })
})

describe('increased contrast reaches AAA (7:1) for the muted text steps', () => {
  const varsFor = (palette: string, mode: 'light' | 'dark') => {
    const selectors = [':root']
    if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
    selectors.push(mode === 'dark' ? '.dark' : "html[data-lh-contrast='more']")
    if (mode === 'dark') selectors.push("html.dark[data-lh-contrast='more']")
    return collectVars(blocks, selectors)
  }

  for (const palette of PALETTE_IDS) {
    for (const mode of ['light', 'dark'] as const) {
      it(`${palette} ${mode}: --text-secondary/tertiary/faint clear 7:1 on their surfaces`, () => {
        const vars = varsFor(palette, mode)
        const surfaces =
          mode === 'light' ? ['--n-50', '--n-100'] : ['--hub-bg', '--hub-panel', '--hub-panel-2']
        for (const token of ['--text-secondary', '--text-tertiary', '--text-faint']) {
          const fg = resolve(token, vars)
          for (const surface of surfaces) {
            const bg = resolve(surface, vars)
            const ratio = contrastRatio(over(fg, bg), bg)
            expect(
              ratio,
              `${palette} ${mode} ${token} on ${surface} = ${ratio.toFixed(2)}:1 (need 7:1)`,
            ).toBeGreaterThanOrEqual(7)
          }
        }
      })
    }
  }
})
