import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { NO_OS_PREFERENCES, ROOT_PROPERTIES, resolveRootState } from '../src/settings/appearance'
import {
  MIN_TEXT_FLOOR_MAX_PX,
  READING_TYPOGRAPHY_PROPERTIES,
  READING_TYPOGRAPHY_SETTINGS,
  normalizeMinTextFloor,
  resolveTypography,
  type TypographyInput,
} from '../src/settings/typography'

/** Which input each setting writes. A setting added without an entry here fails the first test. */
const FIELD: Record<string, keyof TypographyInput> = {
  'study.reading-leading': 'readingLeading',
  'study.reading-measure': 'readingMeasure',
  'study.reading-align': 'readingAlign',
  'study.letter-spacing-setting': 'letterSpacing',
  'study.paragraph-spacing-setting': 'paragraphSpacing',
  'study.hyphenation-preference': 'hyphenation',
  'appearance.minimum-text-size-floor': 'minTextFloorPx',
}

/** What a fresh install paints with: no stored value anywhere. */
const DEFAULTS = resolveTypography({})

describe('reading typography settings (spec 13, settings > study)', () => {
  it('registers every setting this module owns', () => {
    for (const id of READING_TYPOGRAPHY_SETTINGS) {
      const def = SETTINGS_REGISTRY.get(id)
      expect(def, `${id} is not in the registry`).toBeDefined()
      expect(def!.labelKey).toMatch(/\.label$/)
      expect(def!.descriptionKey).toMatch(/\.description$/)
      expect(def!.scope).toBe('device')
      expect(def!.apply).toBe('live')
      expect(['enum', 'number']).toContain(def!.type)
      if (def!.type === 'enum') {
        expect(def!.options?.length).toBeGreaterThan(1)
        expect(def!.options).toContain(def!.default as string)
      }
    }
  })

  it('maps every setting to an input the resolver reads', () => {
    for (const id of READING_TYPOGRAPHY_SETTINGS) {
      expect(FIELD[id], `${id} has no resolver input`).toBeDefined()
    }
  })

  it('paints one custom property per setting, and the applier owns each one', () => {
    const { properties } = resolveRootState({}, NO_OS_PREFERENCES)
    expect(READING_TYPOGRAPHY_PROPERTIES.length).toBe(READING_TYPOGRAPHY_SETTINGS.length)
    for (const name of READING_TYPOGRAPHY_PROPERTIES) {
      expect(properties[name], `${name} is never written`).toBeTruthy()
      // A property the applier writes but does not own would survive a reset.
      expect(ROOT_PROPERTIES).toContain(name)
    }
  })

  it('changes exactly one property when one setting changes', () => {
    for (const id of READING_TYPOGRAPHY_SETTINGS) {
      const def = SETTINGS_REGISTRY.get(id)!
      const field = FIELD[id]
      if (def.type !== 'enum') continue
      for (const option of def.options ?? []) {
        if (option === def.default) continue
        const next = resolveTypography({ [field]: option })
        const changed = Object.keys(DEFAULTS).filter((k) => next[k] !== DEFAULTS[k])
        expect(changed.length, `${id}=${option} changed ${changed.join(', ')}`).toBe(1)
      }
    }
  })

  it('paints the registry default, so the row and the surface cannot drift', () => {
    for (const id of READING_TYPOGRAPHY_SETTINGS) {
      const def = SETTINGS_REGISTRY.get(id)!
      const painted = resolveTypography({ [FIELD[id]]: def.default })
      expect(painted, `${id} paints something other than its default`).toEqual(DEFAULTS)
    }
  })

  it('opens a reading surface on a bounded measure, not on the unbounded one', () => {
    const measure = SETTINGS_REGISTRY.get('study.reading-measure')!
    // The row exists to shorten a line; a surface that opens on `full` opens on its longest line.
    expect(measure.default).not.toBe('full')
    expect(resolveTypography({ readingMeasure: measure.default })['--lh-reading-measure']).not.toBe(
      'none',
    )
  })

  it('falls back to the default for a stored value that is not an option', () => {
    expect(resolveTypography({ readingLeading: 'enormous' })).toEqual(DEFAULTS)
    expect(resolveTypography({ readingLeading: null })).toEqual(DEFAULTS)
    expect(resolveTypography({ hyphenation: 42 })).toEqual(DEFAULTS)
  })

  it('clamps the text floor to the row it is set from', () => {
    expect(normalizeMinTextFloor(0)).toBe(0)
    expect(normalizeMinTextFloor(-4)).toBe(0)
    expect(normalizeMinTextFloor(12)).toBe(12)
    expect(normalizeMinTextFloor(99)).toBe(MIN_TEXT_FLOOR_MAX_PX)
    expect(normalizeMinTextFloor('12')).toBe(12)
    expect(normalizeMinTextFloor('wide')).toBe(0)
    expect(resolveTypography({ minTextFloorPx: 14 })['--lh-min-font-size']).toBe('14px')
  })
})
