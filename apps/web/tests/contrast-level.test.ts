/**
 * Contrast level preference and the theme marks (ACC-022, THM-001 rule 2).
 *
 * The measurement itself is tested in core. This file is about the surface: the
 * setting exists with the right scope, every failing area has a label in both
 * languages, and the marks are wired where the palettes are chosen.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PALETTE_CONTRAST_PAIRS } from '@learning-hub/core/settings/theme-compliance'
import { SETTINGS_REGISTRY, syncableSettingIds } from '@learning-hub/core/settings/registry'
import { CONTRAST_LEVELS } from '@learning-hub/core'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import {
  areaLabel,
  readPaletteTokens,
  summarizeMarks,
} from '../src/components/settings/PaletteContrastMarks'
import { PALETTE_IDS } from '../src/lib/palettes'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const web = (p: string) => readFileSync(join(WEB, p), 'utf8')
const ID = 'appearance.contrast-level'

describe('the setting', () => {
  it('is a registry enum with the two levels and AA as the default', () => {
    const def = SETTINGS_REGISTRY.get(ID)
    expect(def).toBeDefined()
    expect(def!.type).toBe('enum')
    // The stored value is lower-case, the WCAG level is upper-case; the
    // normaliser is the one place that crosses between them.
    expect(def!.options).toEqual(CONTRAST_LEVELS.map((l) => l.toLowerCase()))
    expect(def!.default).toBe('aa')
    expect(def!.apply).toBe('live')
  })

  it('syncs per account, because the level follows the person (ACC-022 rule 4)', () => {
    expect(SETTINGS_REGISTRY.get(ID)!.scope).toBe('account')
    expect(syncableSettingIds(SETTINGS_REGISTRY)).toContain(ID)
  })
})

describe('the marks', () => {
  it('labels every pair that can fail, in both languages', () => {
    for (const pair of PALETTE_CONTRAST_PAIRS) {
      const key = `settings.appearance.contrastMarks.area.${pair.id}`
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
      expect(ar[key]).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('falls back to the pair id when a label is missing, rather than rendering a key', () => {
    const t = (k: string) => k
    expect(areaLabel('border-on-bg', t)).toBe('border-on-bg')
    const real = (k: string) => (k.endsWith('border-on-bg') ? 'hairline on the page' : k)
    expect(areaLabel('border-on-bg', real)).toBe('hairline on the page')
  })

  it('reads nothing without a document, so a server render cannot crash on it', () => {
    expect(readPaletteTokens('calm', null)).toEqual({})
  })

  it('marks every palette the picker offers, at the chosen level', () => {
    const src = web('src/components/settings/PaletteContrastMarks.tsx')
    expect(src).toContain('PALETTES.map((p) => checkPalette(p.id, readPaletteTokens(p.id), level))')
    expect(src).toContain('useContrastLevel()')
    expect(web('src/lib/contrast-level.ts')).toContain(
      "useStoredSetting<string>('appearance.contrast-level')",
    )
    expect(PALETTE_IDS.length).toBeGreaterThanOrEqual(7)
  })

  it('says one thing, not a wall: a shared token becomes one line', () => {
    const pair = (fg: string) => ({
      id: fg,
      fg,
      bg: '--hub-bg',
      ratio: 1.9,
      required: 3,
      passes: false,
    })
    const failing = (palette: string, fgs: string[]) => ({
      palette,
      level: 'AA' as const,
      passes: false,
      failing: fgs.map(pair),
      checked: [],
    })
    // Every palette misses the same pairs: one cause, said once.
    expect(
      summarizeMarks([
        failing('a', ['--hub-border-strong']),
        failing('b', ['--hub-border-strong']),
      ]),
    ).toEqual({ kind: 'shared-pairs', pairs: ['--hub-border-strong'], count: 2 })
    // Different causes: a count, not a claim about one token.
    expect(summarizeMarks([failing('a', ['--hub-border']), failing('b', ['--ac-strong'])])).toEqual(
      {
        kind: 'mixed',
        pairs: [],
        count: 2,
      },
    )
    // Nothing failing: say so, and show no disclosure at all.
    expect(summarizeMarks([])).toEqual({ kind: 'all', pairs: [], count: 0 })
    expect(
      summarizeMarks([{ palette: 'a', level: 'AA', passes: true, failing: [], checked: [] }]),
    ).toEqual({ kind: 'all', pairs: [], count: 0 })
  })

  it('keeps the full pairs behind a disclosure rather than on the surface', () => {
    const src = web('src/components/settings/PaletteContrastMarks.tsx')
    expect(src).toContain('<details')
    expect(src).toContain('contrastMarks.details')
    expect(src).toContain("summary.kind !== 'all'")
  })

  it('is rendered under the palette picker, and the level row in Appearance', () => {
    expect(web('app/settings/page.tsx')).toContain('<PaletteContrastMarks />')
    expect(web('app/settings/sections/AppearanceSection.tsx')).toContain('<ContrastLevelRow />')
  })
})

describe('the level rows are translated', () => {
  const keys = [
    'settings.appearance.contrastLevel.label',
    'settings.appearance.contrastLevel.description',
    'settings.appearance.contrastLevel.option.aa',
    'settings.appearance.contrastLevel.option.aaa',
    'settings.appearance.contrastMarks.heading',
    'settings.appearance.contrastMarks.passes',
    'settings.appearance.contrastMarks.fails',
    'settings.appearance.contrastMarks.summaryAll',
    'settings.appearance.contrastMarks.summaryShared',
    'settings.appearance.contrastMarks.summaryMixed',
    'settings.appearance.contrastMarks.details',
  ]

  it('has every key in English and Arabic', () => {
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })
})
