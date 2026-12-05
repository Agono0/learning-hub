/**
 * Arabic font choice (THM-004) and the bundled font policy it sits on (FNT-001).
 *
 * These are the rules that would otherwise only be visible by looking at the
 * screen in the right language: the choice is per device and never syncs, the
 * face resolves to a bundled family, leading follows that face's metrics, the
 * preview carries the marks that clip, the device stack warns, and the reset
 * goes back to the platform default.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ARABIC_FACES,
  ARABIC_FACE_FAMILY,
  ARABIC_FACE_LEADING,
  ARABIC_PREVIEW_SAMPLE,
  ARABIC_PREVIEW_SCALE,
  BUNDLED_FONTS,
  DEFAULT_ARABIC_FACE,
  FONT_LICENSES,
  ROOT_ATTRIBUTES,
  ROOT_PROPERTIES,
  SETTINGS_REGISTRY,
  fontAttribution,
  fontStorageLine,
  normalizeArabicFace,
  resolveRootState,
  syncableSettingIds,
  NO_OS_PREFERENCES,
} from '@learning-hub/core'
import { en as lane_en_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'
import { ar as lane_ar_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { ar as lane_ar_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { ar as lane_ar_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { ar as lane_ar_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { ar as lane_ar_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { ar as lane_ar_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { ar as lane_ar_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { ar as lane_ar_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { ar as lane_ar_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { ar as lane_ar_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { ar as lane_ar_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { ar as lane_ar_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'

const en = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}
const ar = {
  ...lane_ar_l3_settings,
  ...lane_ar_l3_diagnostics,
  ...lane_ar_l3_shell,
  ...lane_ar_l3_designer,
  ...lane_ar_l3_dash,
  ...lane_ar_l3_permission,
  ...lane_ar_l3_notifications,
  ...lane_ar_l3_rooms,
  ...lane_ar_l3_pages_ws,
  ...lane_ar_l3_ambient,
  ...lane_ar_l3_updates,
  ...lane_ar_l3_focus,
}

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const web = (p: string) => readFileSync(join(WEB, p), 'utf8')
const ID = 'appearance.arabic-face'

describe('THM-004 the setting is per device and live', () => {
  it('is declared once in the registry with a default and the three faces', () => {
    const def = SETTINGS_REGISTRY.get(ID)
    expect(def).toBeDefined()
    expect(def!.type).toBe('enum')
    expect(def!.options).toEqual([...ARABIC_FACES])
    expect(def!.default).toBe(DEFAULT_ARABIC_FACE)
    expect(def!.section).toBe('appearance')
    expect(def!.apply).toBe('live')
  })

  it('never syncs: device scope keeps it out of the sync payload (rule 2)', () => {
    expect(SETTINGS_REGISTRY.get(ID)!.scope).toBe('device')
    expect(syncableSettingIds(SETTINGS_REGISTRY)).not.toContain(ID)
  })

  it('does not touch the Latin faces (rule 2)', () => {
    // The Arabic choice writes one family property. It never writes the Latin
    // ones, so a reader who picks Naskh keeps Inter, Sora and Newsreader.
    for (const face of ARABIC_FACES) {
      expect(ARABIC_FACE_FAMILY[face]).not.toContain('--font-heading')
      expect(ARABIC_FACE_FAMILY[face]).not.toContain('--font-serif')
    }
    const props = resolveRootState({ arabicFace: 'naskh' }, NO_OS_PREFERENCES).properties
    expect(Object.keys(props).filter((k) => /font-(body|heading|serif)/.test(k))).toEqual([])
    // And the Latin faces are declared separately, not as Arabic choices.
    expect(BUNDLED_FONTS.some((f) => f.face === 'latin')).toBe(true)
  })
})

describe('THM-004 the choice reaches the page', () => {
  it('resolves each face to its own family on <html>', () => {
    for (const face of ARABIC_FACES) {
      const state = resolveRootState({ arabicFace: face }, NO_OS_PREFERENCES)
      expect(state.attributes['data-lh-arabic-face']).toBe(face)
      expect(state.properties['--lh-arabic-face']).toBe(ARABIC_FACE_FAMILY[face])
    }
  })

  it('carries leading from the face metrics, and naskh leads looser than plex (rule 3)', () => {
    const plex = resolveRootState({ arabicFace: 'plex' }, NO_OS_PREFERENCES).properties
    const naskh = resolveRootState({ arabicFace: 'naskh' }, NO_OS_PREFERENCES).properties
    expect(Number(naskh['--lh-arabic-leading'])).toBeGreaterThan(
      Number(plex['--lh-arabic-leading']),
    )
    expect(Number(naskh['--lh-arabic-heading'])).toBeGreaterThan(
      Number(plex['--lh-arabic-heading']),
    )
    expect(plex['--lh-arabic-leading']).toBe(String(ARABIC_FACE_LEADING.plex.body))
  })

  it('falls back to the default for a missing or unknown value (SET-003)', () => {
    expect(normalizeArabicFace('comic')).toBe(DEFAULT_ARABIC_FACE)
    expect(normalizeArabicFace(undefined)).toBe(DEFAULT_ARABIC_FACE)
    expect(resolveRootState({}, NO_OS_PREFERENCES).attributes['data-lh-arabic-face']).toBe(
      DEFAULT_ARABIC_FACE,
    )
  })

  it('owns its attribute and properties, so a reset clears them (SET-005)', () => {
    expect(ROOT_ATTRIBUTES).toContain('data-lh-arabic-face')
    expect(ROOT_PROPERTIES).toContain('--lh-arabic-face')
    expect(ROOT_PROPERTIES).toContain('--lh-arabic-leading')
    expect(ROOT_PROPERTIES).toContain('--lh-arabic-heading')
  })

  it('is written by the applier and read by the Arabic CSS rules', () => {
    expect(web('src/components/AppearanceApplier.tsx')).toContain(
      "readStoredSetting('appearance.arabic-face')",
    )
    const css = web('app/globals.css')
    expect(css).toMatch(/:lang\(ar\)[^{]*\{[^}]*font-family:\s*var\(--lh-arabic-face/)
    expect(css).toMatch(/line-height:\s*var\(--lh-arabic-leading/)
    expect(css).toMatch(/line-height:\s*var\(--lh-arabic-heading/)
  })
})

describe('THM-004 the preview proves it', () => {
  const marks = [...ARABIC_PREVIEW_SAMPLE]
  const has = (cp: number) => marks.some((c) => c.codePointAt(0) === cp)

  it('carries harakat, a shadda and all three tanween forms (rule 1)', () => {
    expect(has(0x064e)).toBe(true) // fatha
    expect(has(0x064f)).toBe(true) // damma
    expect(has(0x0650)).toBe(true) // kasra
    expect(has(0x0651)).toBe(true) // shadda
    expect(has(0x064b)).toBe(true) // fathatan
    expect(has(0x064c)).toBe(true) // dammatan
    expect(has(0x064d)).toBe(true) // kasratan
  })

  it('renders at 150% text size in the chosen face, with nothing to clip it (acceptance)', () => {
    expect(ARABIC_PREVIEW_SCALE).toBe(1.5)
    const picker = web('src/components/settings/ArabicFontPicker.tsx')
    expect(picker).toContain('ARABIC_PREVIEW_SAMPLE')
    expect(picker).toContain('calc(${ARABIC_PREVIEW_SCALE}rem * var(--lh-font-scale, 1))')
    expect(picker).toContain("lineHeight: 'var(--lh-arabic-leading, 1.75)'")
    // A fixed height, an overflow clip or truncation would hide exactly the
    // clipping the acceptance is about.
    expect(picker).not.toMatch(/overflow-hidden|truncate|line-clamp|h-\d+\b/)
  })

  it('warns that the device stack renders marks differently (FNT-001 rule 4)', () => {
    const picker = web('src/components/settings/ArabicFontPicker.tsx')
    expect(picker).toContain("face === 'system'")
    expect(picker).toContain('settings.appearance.arabicFace.systemWarning')
    expect(en['settings.appearance.arabicFace.systemWarning']).toMatch(/diacritics/i)
    expect(ar['settings.appearance.arabicFace.systemWarning']).toBeTruthy()
  })

  it('resets to the platform default (rule 4)', () => {
    const picker = web('src/components/settings/ArabicFontPicker.tsx')
    expect(picker).toMatch(/disabled=\{face === \(def\.default as string\)\}/)
    expect(picker).toContain('writeStoredSetting(SETTING_ID, def.default)')
  })

  it('renders in Settings > Appearance', () => {
    expect(web('app/settings/sections/AppearanceSection.tsx')).toContain('<ArabicFontPicker />')
  })
})

describe('FNT-001 bundled font policy', () => {
  it('bundles at least one Arabic face with full diacritic coverage (rule 1)', () => {
    const arabic = BUNDLED_FONTS.filter((f) => f.face !== 'latin')
    expect(arabic.length).toBeGreaterThanOrEqual(2)
    for (const font of arabic) expect(font.fullDiacriticCoverage).toBe(true)
    // Both Arabic choices the picker offers are bundled, not fetched.
    for (const face of ARABIC_FACES.filter((f) => f !== 'system')) {
      expect(arabic.some((f) => f.face === face)).toBe(true)
    }
  })

  it('loads both Arabic faces through next/font, so they work offline', () => {
    const layout = web('app/layout.tsx')
    expect(layout).toMatch(/variable:\s*'--font-arabic'/)
    expect(layout).toMatch(/variable:\s*'--font-arabic-naskh'/)
    expect(layout).toContain('Noto_Naskh_Arabic')
    expect(layout).toContain('arabicNaskh.variable')
  })

  it('names every bundled face in the license list and the attributions (rules 1, 5)', () => {
    for (const font of BUNDLED_FONTS) {
      const license = FONT_LICENSES[font.license]
      expect(license, font.family).toBeDefined()
      expect(license.attributionRequired).toBe(true)
      expect(font.copyright.length).toBeGreaterThan(0)
      expect(font.sourceUrl).toMatch(/^https:\/\//)
    }
  })

  it('gives the Arabic choices an attribution line, and the device stack none', () => {
    expect(fontAttribution('plex')?.family).toBe('IBM Plex Sans Arabic')
    expect(fontAttribution('naskh')?.family).toBe('Noto Naskh Arabic')
    expect(fontAttribution('naskh')?.licenseName).toBe('SIL Open Font License 1.1')
    expect(fontAttribution('system')).toBeNull()
    expect(fontAttribution('nonsense')).toBeNull()
  })

  it('reports fonts as their own storage line, and never invents a size (rule 2)', () => {
    const empty = fontStorageLine()
    expect(empty.id).toBe('fonts')
    expect(empty.bytes).toBeNull()
    expect(empty.measured).toEqual([])
    expect(empty.unmeasured.length).toBe(BUNDLED_FONTS.length)

    const partial = fontStorageLine({ 'IBM Plex Sans Arabic': 120_000 })
    expect(partial.bytes).toBe(120_000)
    expect(partial.measured).toEqual(['IBM Plex Sans Arabic'])
    expect(partial.unmeasured).toContain('Noto Naskh Arabic')

    const full = fontStorageLine(Object.fromEntries(BUNDLED_FONTS.map((f) => [f.family, 1_000])))
    expect(full.bytes).toBe(BUNDLED_FONTS.length * 1_000)
    expect(full.unmeasured).toEqual([])
  })
})

describe('the rows are translated in both languages (I18N-001)', () => {
  const keys = [
    'settings.appearance.arabicFace.label',
    'settings.appearance.arabicFace.description',
    'settings.appearance.arabicFace.option.plex',
    'settings.appearance.arabicFace.option.naskh',
    'settings.appearance.arabicFace.option.system',
    'settings.appearance.arabicFace.systemWarning',
    'settings.appearance.arabicFace.previewLabel',
    'settings.appearance.arabicFace.reset',
    'settings.appearance.arabicFace.attribution',
  ]

  it('has every key in English and Arabic, with Arabic actually in Arabic', () => {
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
    expect(ar['settings.appearance.arabicFace.label']).toMatch(/[\u0600-\u06FF]/)
    expect(ar['settings.appearance.arabicFace.systemWarning']).toMatch(/[\u0600-\u06FF]/)
  })

  it('uses the optionKey convention the registry renderer reads', () => {
    expect(en['settings.appearance.arabicFace.option.naskh']).toBe('Noto Naskh Arabic')
  })
})
