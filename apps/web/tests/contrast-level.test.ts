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
import {
  CONTRAST_LEVELS,
  PALETTE_CONTRAST_PAIRS,
  SETTINGS_REGISTRY,
  syncableSettingIds,
} from '@learning-hub/core'
import { en, ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { areaLabel, readPaletteTokens } from '../src/components/settings/PaletteContrastMarks'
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
    expect(src).toContain("useStoredSetting<string>('appearance.contrast-level')")
    expect(PALETTE_IDS.length).toBeGreaterThanOrEqual(7)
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
  ]

  it('has every key in English and Arabic', () => {
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })
})
