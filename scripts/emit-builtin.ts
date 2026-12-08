import { readFileSync, writeFileSync } from 'node:fs'
import {
  collectVars,
  parseCssCustomProperties,
  parseColor,
} from '../packages/core/src/design-tokens/index'
import { THEMEABLE_TOKEN_NAMES } from '../packages/core/src/design-systems/registry'

const css = readFileSync(new URL('../apps/web/app/globals.css', import.meta.url), 'utf8')
const blocks = parseCssCustomProperties(css)
const PALETTES: [string, string][] = [
  ['atelier', 'Atelier'],
  ['calm', 'Calm'],
  ['forest', 'Forest'],
  ['ocean', 'Ocean'],
  ['sunset', 'Sunset'],
  ['blossom', 'Blossom'],
  ['midnight', 'Midnight'],
]

function hex(v: string | undefined, vars: Record<string, string>): string | undefined {
  if (!v) return undefined
  const rgb = parseColor(v, vars)
  if (!rgb) return undefined
  const c = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${c(rgb.r)}${c(rgb.g)}${c(rgb.b)}`
}

function paletteDecls(p: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const block of blocks) {
    const sels = block.selector.split(',').map((s) => s.trim())
    const matches =
      p === 'calm' ? sels.includes("[data-theme='calm']") : sels.includes(`[data-theme='${p}']`)
    if (matches) Object.assign(out, block.decls)
  }
  return out
}

const entries: string[] = []
for (const [p, label] of PALETTES) {
  const lightVars = collectVars(blocks, [':root', `[data-theme='${p}']`])
  const darkVars = collectVars(blocks, [':root', `[data-theme='${p}']`, '.dark'])
  const decls = paletteDecls(p)
  const seedsLight = {
    bg: hex(lightVars['--n-50'], lightVars),
    surface: hex(lightVars['--n-100'], lightVars),
    text: hex(lightVars['--n-900'], lightVars),
    accent: hex(lightVars['--ac-strong'], lightVars),
  }
  const seedsDark = {
    bg: hex(darkVars['--hub-bg'], darkVars),
    surface: hex(darkVars['--hub-panel'], darkVars),
    text: hex(darkVars['--n-100'], darkVars),
    accent: hex(darkVars['--ac-strong'], darkVars),
  }
  const overridesLight: Record<string, string> = {}
  const overridesDark: Record<string, string> = {}
  // Every themeable token the stylesheet resolves for this palette and mode is
  // carried as an override, so the built-in design reproduces the shipped look
  // exactly (the bridge test compares token by token).
  for (const [name, value] of Object.entries(lightVars)) {
    if (!THEMEABLE_TOKEN_NAMES.has(name)) continue
    overridesLight[name] = hex(value, lightVars) ?? value
  }
  for (const [name, value] of Object.entries(darkVars)) {
    if (!THEMEABLE_TOKEN_NAMES.has(name)) continue
    overridesDark[name] = hex(value, darkVars) ?? value
  }
  void decls
  const quote = (v: string) => `'${v.replace(/\s+/g, ' ').trim()}'`
  const map = (m: Record<string, string>) =>
    `{\n${Object.entries(m)
      .map(([k, v]) => `      '${k}': ${quote(v)},`)
      .join('\n')}\n    }`
  entries.push(`  {
    id: 'builtin-${p}',
    label: ${quote(label)},
    seeds: {
      light: {
        bg: ${quote(seedsLight.bg!)},
        surface: ${quote(seedsLight.surface!)},
        text: ${quote(seedsLight.text!)},
        accent: ${quote(seedsLight.accent!)},
      },
      dark: {
        bg: ${quote(seedsDark.bg!)},
        surface: ${quote(seedsDark.surface!)},
        text: ${quote(seedsDark.text!)},
        accent: ${quote(seedsDark.accent!)},
      },
    },
    overrides: {
      light: ${map(overridesLight)},
      dark: ${map(overridesDark)},
    },
  },`)
}

const header = `/**
 * The seven built-in palettes, expressed as design-system seeds plus the token
 * overrides that make them identical to \`apps/web/app/globals.css\`.
 *
 * Why duplicate the values instead of reading the stylesheet: the editor has to
 * be able to say "start from Ocean", and the marketplace has to be able to show
 * a preview of it, without a browser and without a build step. The duplication is
 * safe because \`packages/core/tests/design-systems-builtin.test.ts\` derives each
 * palette from these seeds and fails if a single token differs from the CSS.
 *
 * Seeds are the resolved page/panel/text/accent colours for each mode; overrides
 * carry the hand-tuned values (the tint, the accent steps, the Atelier radii and
 * serif display face) that a seed-only derivation cannot reproduce exactly.
 */
import type { DesignSeeds, TokenMap } from '@learning-hub/core/design-systems/schema'

export interface BuiltinPalette {
  /** \`builtin-<palette>\`, stable across releases so a design can reference it. */
  id: string
  label: string
  seeds: { light: DesignSeeds; dark: DesignSeeds }
  overrides: { light: TokenMap; dark: TokenMap }
}

export const BUILTIN_PALETTES: readonly BuiltinPalette[] = [
${entries.join('\n')}
]
`

writeFileSync(
  new URL('../packages/core/src/design-systems/builtin-data.ts', import.meta.url),
  header,
)
console.log('written', entries.length, 'palettes')
