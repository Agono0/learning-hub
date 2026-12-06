/**
 * Charts, diagrams and canvases paint from theme tokens, not literals.
 *
 * A literal in an SVG colour attribute (`stroke="#6366f1"`) is invisible to every token guard this
 * repo has: it ignores the palette (a `forest` or `atelier` reader still gets indigo), it ignores
 * the mode (slate-600 `#475569` axis labels measure ~2.4:1 on `--hub-panel`), and the increased
 * contrast setting cannot reach it, because there is no token to strengthen. The same is true of a
 * raw ramp step: `--n-200` is mode-INDEPENDENT by design (globals.css says so), so it is a light
 * neutral that paints a near-white ring on an ink panel — which is what the database donut track
 * did before this change.
 *
 * This guard holds the line for the components that were converted: no literal colour and no raw
 * ramp step in an SVG colour attribute under `apps/web/src`, every token used there must be
 * declared, and the text-grade tokens those charts label with must clear AA on both surfaces in
 * every palette. It is a source scan, not a renderer: it cannot see a colour passed through a
 * variable, which is why the dynamic ones (`fill={baseColor}`) are out of scope by construction.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve as pathResolve } from 'node:path'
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
const SRC = join(WEB, 'src')

const globalsCss = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
const paletteCss = readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8')
const blocks = parseCssCustomProperties(`${globalsCss}\n${paletteCss}`)
const declared = new Set<string>()
for (const block of blocks) for (const name of Object.keys(block.decls)) declared.add(name)

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path))
    else if (entry.name.endsWith('.tsx')) out.push(path)
  }
  return out
}

/** Colour-bearing presentation attributes whose value is a plain string literal. */
const COLOUR_ATTR = /(?:^|\s)(stroke|fill|stopColor)="([^"]*)"/g

/** The same attributes set from a JS expression, where the literal hides inside the expression. */
const COLOUR_EXPR = /(?:^|\s)(stroke|fill|stopColor)=\{([^}]*)\}/g

interface Site {
  file: string
  attr: string
  value: string
}

function colourAttributeSites(): Site[] {
  const sites: Site[] = []
  for (const file of walk(SRC)) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(COLOUR_ATTR)) {
      sites.push({ file: relative(WEB, file), attr: match[1], value: match[2] })
    }
  }
  return sites
}

/**
 * The one paint that must not follow the theme: a QR symbol.
 *
 * A QR code is read by a camera, not by a person. A decoder needs near-black modules on a
 * near-white background, in both modes and in every palette, so a theme token here is the defect:
 * a mode-aware fill inverts the symbol in dark mode, and a palette tint or a contrast-adjusted
 * token drops the module-to-background ratio below what a scanner tolerates.
 *
 * That paint used to be the literals `#fff` and `#000`, excused by name. It is now two tokens,
 * `--qr-ink` and `--qr-paper`, declared once in `globals.css` outside every palette and mode block
 * (#3451). So nothing in that file needs an exemption any more, and a literal there fails with
 * everything else: the guard below checks the tokens are the ones painted AND that they are still
 * pure black and white, which is the property the exemption used to protect.
 */
const QR_SYMBOL_FILE = 'src/components/capture/QrCreatePanel.tsx'

const sites = colourAttributeSites()

describe('SVG colour attributes resolve through the theme', () => {
  it('finds the attributes it is meant to police (a scan that matches nothing proves nothing)', () => {
    expect(sites.length).toBeGreaterThan(50)
    expect(sites.some((s) => s.value.startsWith('var(--'))).toBe(true)
  })

  it('no literal colour in a stroke, fill or stopColor', () => {
    // `url(#id)` is a paint-server reference, not a colour: strip the reference, then look for one.
    const literals = sites
      .filter((s) => /#|rgba?\(|hsla?\(/.test(s.value.replace(/url\([^)]*\)/g, '')))
      .map((s) => `${s.file}: ${s.attr}="${s.value}"`)
    expect(literals).toEqual([])
  })

  it('paints the QR symbol from the two fixed tokens, and they are still black and white', () => {
    // The exemption this replaces was by file and by value; the property it protected is that the
    // symbol is pure black on pure white in every mode and palette, so that is what is asserted.
    const qr = sites.filter((s) => s.file === QR_SYMBOL_FILE).map((s) => `${s.attr}=${s.value}`)
    expect(qr).toEqual(['fill=var(--qr-paper)', 'fill=var(--qr-ink)'])

    const declaredColour = (name: string) => {
      const found = blocks.map((b) => b.decls[name]).filter((v) => v !== undefined)
      return found.length === 1 ? found[0].trim().toLowerCase() : found
    }
    expect(declaredColour('--qr-ink')).toBe('#000')
    expect(declaredColour('--qr-paper')).toBe('#fff')
  })

  it('no mode-independent ramp step (--n-*) in a colour attribute', () => {
    // The ramp is derived once, from the palette tint, and is not mode-scoped: it is a light
    // neutral by construction, so on an ink panel it paints a bright line.
    const ramp = sites
      .filter((s) => /var\(--n-\d+/.test(s.value))
      .map((s) => `${s.file}: ${s.attr}="${s.value}"`)
    expect(ramp).toEqual([])
  })

  it('every token a colour attribute names is declared', () => {
    const missing = new Set<string>()
    for (const site of sites) {
      for (const match of site.value.matchAll(/var\((--[a-z0-9-]+)/g)) {
        if (!declared.has(match[1])) missing.add(`${match[1]} (${site.file})`)
      }
    }
    expect([...missing]).toEqual([])
  })

  it('no literal colour in a colour attribute set from an expression', () => {
    // `stroke={isSelected ? '#06b6d4' : '#94a3b8'}` hides two literals from a scan of quoted
    // attribute values, and they are the ones that matter most: a state colour that never follows
    // the palette. `node.color || 'var(--ac-text)'` is fine — the fallback is a token.
    const literals: string[] = []
    for (const file of walk(SRC)) {
      for (const match of readFileSync(file, 'utf8').matchAll(COLOUR_EXPR)) {
        const expression = match[2].replace(/url\([^)]*\)/g, '')
        if (/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(/.test(expression)) {
          literals.push(`${relative(WEB, file)}: ${match[1]}={${match[2].trim()}}`)
        }
      }
    }
    expect(literals).toEqual([])
  })
})

describe('the tokens the charts label with clear AA in both modes', () => {
  /** Text-grade tokens the converted charts paint labels and markers with. */
  const LABEL_TOKENS = [
    '--ac-text',
    '--text-secondary',
    '--text-tertiary',
    '--text-strong',
    '--status-success-text',
    '--status-info-text',
    '--danger-text',
  ]

  const resolve = (name: string, vars: Record<string, string>): Rgb => {
    const raw = vars[name]
    if (raw === undefined) throw new Error(`token ${name} not found in the stylesheet`)
    const color = parseColor(raw, vars)
    if (!color) throw new Error(`token ${name} = "${raw}" did not parse`)
    return color
  }

  /** What gets painted when a token with alpha sits on a surface. */
  const over = (color: Rgb, surface: Rgb): Rgb => {
    const a = color.a ?? 1
    return {
      r: color.r * a + surface.r * (1 - a),
      g: color.g * a + surface.g * (1 - a),
      b: color.b * a + surface.b * (1 - a),
      a: 1,
    }
  }

  for (const palette of PALETTE_IDS) {
    for (const mode of ['light', 'dark'] as const) {
      it(`${palette} ${mode}: label tokens clear 4.5:1 on the surface they sit on`, () => {
        const selectors = [':root']
        if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
        if (mode === 'dark') selectors.push('.dark')
        const vars = collectVars(blocks, selectors)
        const surfaces = mode === 'light' ? ['--n-50', '--n-100'] : ['--hub-bg', '--hub-panel']
        for (const token of LABEL_TOKENS) {
          const fg = resolve(token, vars)
          for (const surface of surfaces) {
            const bg = resolve(surface, vars)
            const ratio = contrastRatio(over(fg, bg), bg)
            expect(
              ratio,
              `${palette} ${mode} ${token} on ${surface} = ${ratio.toFixed(2)}:1 (need 4.5:1)`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      })
    }
  }
})
