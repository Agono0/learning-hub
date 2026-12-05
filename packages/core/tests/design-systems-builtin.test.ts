/**
 * Built-in palette tests (spec MKT-011, MKT-002.4).
 *
 * The bridge is the point: each built-in design must derive to exactly the token
 * values `globals.css` ships for that palette. If someone edits the stylesheet
 * without updating the design data (or the reverse), this fails.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectVars, parseColor, parseCssCustomProperties } from '../src/design-tokens'
import {
  BUILTIN_DESIGNS,
  BUILTIN_DESIGN_IDS,
  BUILTIN_PALETTES,
  THEMEABLE_TOKEN_NAMES,
  builtinDesign,
  deriveDesign,
  deriveTokens,
  isBuiltinDesignId,
  startFromBuiltin,
  toHex,
  validateDesignSystem,
} from '../src/design-systems'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(resolve(here, '../../../apps/web/app/globals.css'), 'utf8')
const blocks = parseCssCustomProperties(css)

/** The declarations of one palette block in the stylesheet. */
function paletteDecls(palette: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const block of blocks) {
    const selectors = block.selector.split(',').map((part) => part.trim())
    const matches =
      palette === 'calm'
        ? selectors.includes("[data-theme='calm']")
        : selectors.includes(`[data-theme='${palette}']`)
    if (matches) Object.assign(out, block.decls)
  }
  return out
}

function varsFor(palette: string, mode: 'light' | 'dark'): Record<string, string> {
  const selectors = [':root']
  if (palette !== 'calm') selectors.push(`[data-theme='${palette}']`)
  if (mode === 'dark') selectors.push('.dark')
  return collectVars(blocks, selectors)
}

describe('built-in designs', () => {
  it('are all valid documents', () => {
    for (const design of BUILTIN_DESIGNS) {
      const result = validateDesignSystem(design)
      expect(result.ok, design.id).toBe(true)
    }
  })

  it('expose a stable id list', () => {
    expect(BUILTIN_DESIGN_IDS).toEqual([
      'builtin-atelier',
      'builtin-calm',
      'builtin-forest',
      'builtin-ocean',
      'builtin-sunset',
      'builtin-blossom',
      'builtin-midnight',
    ])
    expect(isBuiltinDesignId('builtin-calm')).toBe(true)
    expect(isBuiltinDesignId('mine')).toBe(false)
    expect(builtinDesign('builtin-ocean')?.name).toBe('Ocean')
  })

  it('pass the contrast gate in both modes', () => {
    for (const design of BUILTIN_DESIGNS) {
      const result = deriveDesign(design)
      expect(result.light.report.failures, `${design.id} light`).toEqual([])
      expect(result.dark.report.failures, `${design.id} dark`).toEqual([])
    }
  })

  it('derive to exactly the token values the stylesheet ships', () => {
    for (const palette of BUILTIN_PALETTES) {
      const design = builtinDesign(palette.id)
      if (!design) throw new Error(`missing ${palette.id}`)
      const decls = paletteDecls(palette.id.replace('builtin-', ''))
      const light = deriveTokens(design, 'light')
      const dark = deriveTokens(design, 'dark')
      const lightVars = varsFor(palette.id.replace('builtin-', ''), 'light')
      const darkVars = varsFor(palette.id.replace('builtin-', ''), 'dark')
      for (const [name, raw] of Object.entries(decls)) {
        if (!THEMEABLE_TOKEN_NAMES.has(name)) continue
        const vars = name.startsWith('--hub-') ? darkVars : lightVars
        const rgb = parseColor(raw, vars)
        const expected = rgb ? toHex(rgb) : raw
        const actual = name.startsWith('--hub-') ? dark[name] : light[name]
        expect(actual, `${palette.id} ${name}`).toBe(expected)
      }
    }
  })

  it('start a new design with a fresh identity', () => {
    const copy = startFromBuiltin('builtin-forest', 'my-forest', 'My forest')
    expect(copy?.id).toBe('my-forest')
    expect(copy?.name).toBe('My forest')
    expect(copy?.tags).toEqual([])
    expect(copy?.seeds).toEqual(builtinDesign('builtin-forest')?.seeds)
    expect(validateDesignSystem(copy).ok).toBe(true)
    expect(startFromBuiltin('nope', 'x-y-z', 'X')).toBeUndefined()
  })
})
