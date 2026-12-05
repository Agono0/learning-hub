/**
 * Simple mode (spec 16.67 OBS-008): the switch is a valid registry setting, advanced settings stop
 * showing, and search still finds them — marked hidden rather than dropped.
 */
import { describe, expect, it } from 'vitest'
import { defineRegistry, type SettingDef } from '../src/settings/registry'
import { buildSettingsSearchIndex } from '../src/i18n/settings-search'
import {
  SIMPLE_MODE_SETTING,
  hiddenSettings,
  isHiddenInSimpleMode,
  isSectionHiddenInSimpleMode,
  isSimpleMode,
  searchInSimpleMode,
  visibleSettings,
} from '../src/cognitive/simple'

const catalogs = {
  en: { 'a.advanced': 'API tokens', 'a.basic': 'Theme' },
  ar: { 'a.advanced': 'رموز الواجهة', 'a.basic': 'المظهر' },
}

const advanced: SettingDef = {
  id: 'api-tokens',
  section: 'advanced',
  labelKey: 'a.advanced',
  descriptionKey: 'a.advanced',
  type: 'boolean',
  default: false,
  scope: 'account',
  apply: 'live',
}
const basic: SettingDef = {
  id: 'theme',
  section: 'appearance',
  labelKey: 'a.basic',
  descriptionKey: 'a.basic',
  type: 'boolean',
  default: false,
  scope: 'device',
  apply: 'live',
}
const defs = [basic, advanced]

describe('the switch', () => {
  it('is a registry setting the registry accepts', () => {
    expect(() => defineRegistry([SIMPLE_MODE_SETTING])).not.toThrow()
    expect(isSimpleMode(SIMPLE_MODE_SETTING.default)).toBe(false)
    expect(isSimpleMode(true)).toBe(true)
    expect(isSimpleMode('true')).toBe(false)
  })
})

describe('what simple mode shows', () => {
  it('hides the advanced section and keeps the rest', () => {
    expect(visibleSettings(defs, { simple: true }).map((def) => def.id)).toEqual(['theme'])
    expect(visibleSettings(defs, { simple: false })).toHaveLength(2)
    expect(isHiddenInSimpleMode(advanced)).toBe(true)
    expect(hiddenSettings(defs).map((def) => def.id)).toEqual(['api-tokens'])
  })

  it('still finds a hidden setting by search and marks it hidden', () => {
    const index = buildSettingsSearchIndex(defs, catalogs)
    const hits = searchInSimpleMode(index, 'tokens', defs, { simple: true })
    expect(hits).toEqual([{ id: 'api-tokens', section: 'advanced', hidden: true }])
    expect(searchInSimpleMode(index, 'theme', defs, { simple: true })[0]!.hidden).toBe(false)
  })
})

describe('the advanced flag (SET-3 registry metadata)', () => {
  it('hides a row that declares itself advanced even in an ordinary section', () => {
    const flagged = { ...basic, id: 'flagged', advanced: true }
    expect(isHiddenInSimpleMode(flagged)).toBe(true)
    expect(visibleSettings([basic, flagged], { simple: true }).map((d) => d.id)).toEqual(['theme'])
    expect(visibleSettings([basic, flagged], { simple: false })).toHaveLength(2)
  })

  it('never reads an id list: a row with neither the section nor the flag stays visible', () => {
    expect(isHiddenInSimpleMode({ ...basic, advanced: false })).toBe(false)
  })

  it('names the sections it hides', () => {
    expect(isSectionHiddenInSimpleMode('advanced')).toBe(true)
    expect(isSectionHiddenInSimpleMode('appearance')).toBe(false)
  })
})
