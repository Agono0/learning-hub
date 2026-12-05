import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import {
  decodeValue,
  encodeAll,
  encodeDefaults,
  encodeValue,
  valueText,
} from '../src/settings/encoded-values'
import { planRestore, undoRestore } from '../src/state/restore'
import { lintWording } from '../src/state/wording'
import { CATALOGS } from '../src/i18n'

describe('encoded registry values', () => {
  it('round trips every default through the registry', () => {
    for (const def of SETTINGS_REGISTRY.values()) {
      expect(decodeValue(def, encodeValue(def.default))).toEqual(def.default)
    }
  })

  it('refuses a string the registry would not allow', () => {
    const def = SETTINGS_REGISTRY.get('appearance.reduced-motion')!
    expect(decodeValue(def, '"sideways"')).toBeUndefined()
    expect(decodeValue(def, 'not json')).toBeUndefined()
  })

  it('plans a restore that counts only what would change and undoes it exactly', () => {
    const current = { ...encodeAll(SETTINGS_REGISTRY, (d) => d.default) }
    current['appearance.reduced-motion'] = '"reduce"'
    const plan = planRestore(current, encodeDefaults(SETTINGS_REGISTRY))
    expect(plan.changed).toEqual(['appearance.reduced-motion'])
    expect(undoRestore(plan)['appearance.reduced-motion']).toBe('"reduce"')
    expect(planRestore(plan.snapshot, plan.snapshot).changed).toEqual([])
  })

  it('words a value for a row', () => {
    const def = SETTINGS_REGISTRY.get('appearance.reduced-motion')!
    expect(valueText(def, 'reduce', { on: 'On', off: 'Off' })).toBe('reduce')
  })
})

describe('toggle wording lint over the registry (BIN-001)', () => {
  it('leaves no boolean row with a missing state or a double negative', () => {
    const problems = [...SETTINGS_REGISTRY.values()]
      .filter((d) => d.type === 'boolean')
      .flatMap((d) =>
        ['On', 'Off'].flatMap((stateWord) =>
          lintWording({ label: CATALOGS.en[d.labelKey] ?? '', stateWord }).map(
            (p) => `${p.code}:${d.id}`,
          ),
        ),
      )
    expect(problems).toEqual([])
  })
})
