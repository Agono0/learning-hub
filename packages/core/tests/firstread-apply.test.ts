/**
 * Applying the first reading's choices (spec 18/49 WLC-003, WLC-005).
 *
 * The rule the cases hold: nothing is applied before the reader chooses (the reading follows the
 * system), the choice wins after, and the one value the app's own setting cannot carry exactly
 * travels on the reading surface as `--lh-reading-scale`.
 */
import { describe, it, expect } from 'vitest'
import { DEFAULT_A11Y, chooseA11y, skipA11y, type ReadingA11y } from '../src/firstread/a11y'
import { systemDefaults, type ReadingDefaults } from '../src/firstread/defaults'
import {
  READING_ROOT_ATTRIBUTES,
  READING_ROOT_PROPERTIES,
  appFontScaleFor,
  readingRootState,
  resolveReaderAppearance,
  wlcSettingWrites,
} from '../src/firstread/apply'

const LIGHT: ReadingDefaults = { theme: 'light', textScale: 1, language: 'en' }
const DARK: ReadingDefaults = { theme: 'dark', textScale: 1.25, language: 'ar' }

const chosen = (patch: Partial<Omit<ReadingA11y, 'seen'>>): ReadingA11y =>
  chooseA11y(DEFAULT_A11Y, patch)

describe('resolveReaderAppearance', () => {
  it('follows the system before the reader has chosen (WLC-003 rule 1)', () => {
    expect(resolveReaderAppearance(DEFAULT_A11Y, DARK)).toEqual({
      theme: 'dark',
      textScale: 1.25,
      contrast: 'normal',
      motion: 'inherit',
      language: 'ar',
      chosen: false,
    })
  })

  it('treats a skipped screen as seen but unchanged, so the system still shows', () => {
    const skipped = skipA11y()
    const appearance = resolveReaderAppearance(skipped, LIGHT)
    expect(appearance.chosen).toBe(true)
    expect(appearance.textScale).toBe(1)
    expect(appearance.contrast).toBe('normal')
    expect(appearance.motion).toBe('inherit')
  })

  it('lets the choice win over the system (WLC-005 rule 3)', () => {
    const appearance = resolveReaderAppearance(
      chosen({ contrast: 'high', textScale: 1.5, motion: 'reduced' }),
      LIGHT,
    )
    expect(appearance).toMatchObject({
      textScale: 1.5,
      contrast: 'high',
      motion: 'reduce',
      chosen: true,
    })
  })

  it('reads "follow the system" for motion as leaving the app alone', () => {
    expect(resolveReaderAppearance(chosen({ motion: 'system' }), LIGHT).motion).toBe('inherit')
  })
})

describe('readingRootState', () => {
  it('writes the exact scale as a custom property, not a rounded step', () => {
    const state = readingRootState(resolveReaderAppearance(chosen({ textScale: 1.5 }), LIGHT))
    expect(state.properties['--lh-reading-scale']).toBe('1.5')
    expect(state.attributes['data-lh-reading-contrast']).toBe('normal')
    expect(state.attributes['data-lh-reading-motion']).toBe('full')
  })

  it('names every attribute and property it owns', () => {
    const state = readingRootState(resolveReaderAppearance(chosen({ contrast: 'high' }), LIGHT))
    expect(Object.keys(state.attributes).sort()).toEqual([...READING_ROOT_ATTRIBUTES].sort())
    expect(Object.keys(state.properties).sort()).toEqual([...READING_ROOT_PROPERTIES].sort())
  })
})

describe('wlcSettingWrites', () => {
  it('writes nothing before the reader chooses', () => {
    expect(wlcSettingWrites(resolveReaderAppearance(DEFAULT_A11Y, LIGHT))).toEqual([])
  })

  it('maps each text size onto the app scale nearest to it', () => {
    expect(appFontScaleFor(1)).toBe('default')
    expect(appFontScaleFor(1.15)).toBe('large')
    expect(appFontScaleFor(1.3)).toBe('xlarge')
    expect(appFontScaleFor(1.5)).toBe('xlarge')
    expect(appFontScaleFor(0.9)).toBe('small')
  })

  it('writes the choice through to the app settings the choice decided', () => {
    const writes = wlcSettingWrites(
      resolveReaderAppearance(
        chosen({ contrast: 'high', textScale: 1.3, motion: 'reduced' }),
        LIGHT,
      ),
    )
    expect(writes).toEqual([
      { id: 'appearance.font-scale', value: 'xlarge' },
      { id: 'appearance.increased-contrast', value: 'on' },
      { id: 'appearance.reduced-motion', value: 'reduce' },
    ])
  })

  it('writes "normal" and "system" too, because the reader decided them', () => {
    const writes = wlcSettingWrites(
      resolveReaderAppearance(chosen({ contrast: 'normal', motion: 'system' }), LIGHT),
    )
    expect(writes).toContainEqual({ id: 'appearance.increased-contrast', value: 'off' })
    expect(writes).toContainEqual({ id: 'appearance.reduced-motion', value: 'system' })
  })
})

describe('systemDefaults feeds the reading surface', () => {
  it('reads a plain 16px light system as 100 percent, light, English', () => {
    expect(systemDefaults({ prefersDark: false, rootFontPx: 16, language: 'en' })).toEqual(LIGHT)
  })
})
