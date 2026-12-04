import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { PARENT_BY_SETTING, RISKY_SETTINGS } from '../src/settings/annotations'
import { buildRegistryFixture, runDiscoveryChecks } from '../src/discover/checks'
import { A11Y_GROUP_BY_SETTING, ungroupedSettings, unknownHomeSettings } from '../src/discover/home'
import { QUICK_ACCESS_DEFAULT_IDS } from '../src/discover/quick'
import { FOLLOWABLE_SETTINGS } from '../src/discover/follow'

const catalogs = { en: CATALOGS.en, ar: CATALOGS.ar }

describe('the real registry passes the discoverability checks (DPT-008)', () => {
  it('finds no setting that search, Tab or its name cannot reach', () => {
    const findings = runDiscoveryChecks(buildRegistryFixture(SETTINGS_REGISTRY, catalogs))
    expect(findings.map((f) => f.code)).toEqual([])
  })

  it('fails with a named code when a setting loses its synonyms', () => {
    const fixture = buildRegistryFixture(SETTINGS_REGISTRY, catalogs)
    const stripped = fixture.settings.map((d) =>
      d.id === 'appearance.font-scale' ? { ...d, keywords: { en: ['one'], ar: [] } } : d,
    )
    const codes = runDiscoveryChecks({ ...fixture, settings: stripped }).map((f) => f.code)
    expect(codes).toContain('missing_synonyms:appearance.font-scale')
  })

  it('fails when a setting sits past the Tab budget in its section', () => {
    const fixture = buildRegistryFixture(SETTINGS_REGISTRY, catalogs)
    const codes = runDiscoveryChecks({ ...fixture, tabOrder: [] }).map((f) => f.code)
    expect(codes.some((c) => c.startsWith('tab_unreachable:'))).toBe(true)
  })
})

describe('rule modules name only settings the registry declares', () => {
  it('has no drift in the accessibility groups, quick access or follow list', () => {
    expect(unknownHomeSettings(SETTINGS_REGISTRY)).toEqual([])
    for (const id of QUICK_ACCESS_DEFAULT_IDS) expect(SETTINGS_REGISTRY.has(id)).toBe(true)
    for (const id of Object.keys(FOLLOWABLE_SETTINGS)) expect(SETTINGS_REGISTRY.has(id)).toBe(true)
    expect(Object.keys(A11Y_GROUP_BY_SETTING).length).toBeGreaterThan(0)
    expect(ungroupedSettings(SETTINGS_REGISTRY).length).toBeGreaterThan(0)
  })

  it('has boolean parents for every dependent row, and real risky rows', () => {
    for (const [child, parent] of Object.entries(PARENT_BY_SETTING)) {
      expect(SETTINGS_REGISTRY.get(child)?.dependsOn).toBe(parent)
      expect(SETTINGS_REGISTRY.get(parent)?.type).toBe('boolean')
    }
    for (const id of RISKY_SETTINGS) expect(SETTINGS_REGISTRY.get(id)?.risky).toBe(true)
  })
})
