import { describe, expect, it } from 'vitest'
import {
  SETTINGS_REGISTRY,
  SETTINGS_SECTIONS,
  defineRegistry,
  loadSetting,
  resetValue,
  settingsInSection,
  syncableSettingIds,
  type SettingDef,
} from '../src/settings/registry'

const base: SettingDef = {
  id: 'x.y',
  section: 'study',
  labelKey: 'k.l',
  descriptionKey: 'k.d',
  type: 'boolean',
  default: false,
  scope: 'account',
  apply: 'live',
}

describe('settings registry (SET-003, SET-004)', () => {
  it('fails the build on a missing scope, default, section or duplicate id', () => {
    expect(() => defineRegistry([{ ...base, scope: undefined as never }])).toThrow(/scope/)
    expect(() => defineRegistry([{ ...base, default: undefined as never }])).toThrow(/default/)
    expect(() => defineRegistry([{ ...base, section: 'nope' as never }])).toThrow(/section/)
    expect(() => defineRegistry([base, { ...base }])).toThrow(/duplicate/)
    expect(() => defineRegistry([{ ...base, type: 'enum' }])).toThrow(/options/)
    // An invalid default must fail too — otherwise fresh installs start corrupt.
    expect(() => defineRegistry([{ ...base, default: 'yes' as never }])).toThrow(/invalid default/)
  })

  it('loads a valid stored value and falls back on a corrupt one (rule 3)', () => {
    expect(loadSetting(base, true)).toEqual({ value: true, fellBack: false })
    const corrupt = loadSetting(base, 'banana')
    expect(corrupt.fellBack).toBe(true)
    expect(corrupt.value).toBe(false)
  })

  it('enforces number ranges and enum options on load', () => {
    const num: SettingDef = { ...base, id: 'n', type: 'number', default: 0.7, min: 0.1, max: 0.8 }
    expect(loadSetting(num, 0.95).fellBack).toBe(true)
    expect(loadSetting(num, 0.5).fellBack).toBe(false)
    const en: SettingDef = { ...base, id: 'e', type: 'enum', options: ['a', 'b'], default: 'a' }
    expect(loadSetting(en, 'c').fellBack).toBe(true)
    expect(loadSetting(en, 'b').value).toBe('b')
  })

  it('excludes device-scope settings from sync by construction (SET-004)', () => {
    const ids = syncableSettingIds(SETTINGS_REGISTRY)
    expect(ids).toContain('ambient.online-scenes')
    expect(ids).toContain('language.locale')
    expect(ids).not.toContain('ambient.background-audio')
    expect(ids).not.toContain('language.direction-override')
    // Cross-check against the declarations: no device id may appear.
    for (const def of SETTINGS_REGISTRY.values()) {
      if (def.scope === 'device') expect(ids).not.toContain(def.id)
    }
  })

  it('reset always returns the registry default (SET-005)', () => {
    const def = SETTINGS_REGISTRY.get('ambient.volume-cap')!
    expect(resetValue(def)).toBe(0.7)
  })

  it('groups settings by section for the routed pages (SET-001)', () => {
    expect(settingsInSection(SETTINGS_REGISTRY, 'language').map((d) => d.id)).toContain(
      'language.locale',
    )
    expect(settingsInSection(SETTINGS_REGISTRY, 'study').length).toBeGreaterThan(0)
  })

  it('declares every section with a catalog entry name pattern', () => {
    // Section ids double as catalog keys: settings.section.<id>
    expect(SETTINGS_SECTIONS).toContain('language')
    expect(SETTINGS_SECTIONS).toContain('advanced')
  })
})
