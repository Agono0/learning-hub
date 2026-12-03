import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, type SettingDef } from '../src/settings/registry'
import {
  A11Y_GROUPS,
  buildA11yHome,
  groupForSetting,
  resetGroup,
  ungroupedSettings,
  unknownHomeSettings,
} from '../src/discover/home'

describe('accessibility settings home', () => {
  it('lists all five groups in order, even the empty ones', () => {
    const sections = buildA11yHome(SETTINGS_REGISTRY)
    expect(sections.map((s) => s.group)).toEqual([...A11Y_GROUPS])
    expect(sections.every((s) => s.titleKey === `a11y.group.${s.group}`)).toBe(true)
  })

  it('puts each grouped setting under its own group', () => {
    const sections = buildA11yHome(SETTINGS_REGISTRY)
    const vision = sections.find((s) => s.group === 'vision')
    expect(vision?.settings.map((d) => d.id)).toContain('appearance.font-scale')
    const motion = sections.find((s) => s.group === 'motion')
    expect(motion?.settings.map((d) => d.id)).toEqual(['appearance.reduced-motion'])
  })

  it('groups no setting twice', () => {
    const seen = buildA11yHome(SETTINGS_REGISTRY).flatMap((s) => s.settings.map((d) => d.id))
    expect(new Set(seen).size).toBe(seen.length)
  })

  it('has no grouped id the registry does not declare', () => {
    expect(unknownHomeSettings(SETTINGS_REGISTRY)).toEqual([])
  })

  it('resets a group to the declared defaults only', () => {
    const reset = resetGroup(SETTINGS_REGISTRY, 'motion')
    expect(Object.keys(reset)).toEqual(['appearance.reduced-motion'])
    expect(reset['appearance.reduced-motion']).toBe(
      SETTINGS_REGISTRY.get('appearance.reduced-motion')?.default,
    )
  })

  it('reports settings that no group claims', () => {
    const base = SETTINGS_REGISTRY.get('appearance.font-scale') as SettingDef
    const registry = new Map<string, SettingDef>([
      ['a11y.unknown', { ...base, id: 'a11y.unknown' }],
    ])
    expect(ungroupedSettings(registry)).toEqual(['a11y.unknown'])
    expect(groupForSetting('a11y.unknown')).toBeUndefined()
  })
})
