import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, type SettingDef } from '../src/settings/registry'
import { explainSetting, previewFor, resetOne, sameValue } from '../src/discover/explain'

const fontScale = SETTINGS_REGISTRY.get('appearance.font-scale') as SettingDef
const motion = SETTINGS_REGISTRY.get('appearance.reduced-motion') as SettingDef

describe('per setting explanation', () => {
  it('carries the effect key and the declared default', () => {
    const row = explainSetting(fontScale, fontScale.default)
    expect(row.effectKey).toBe(fontScale.descriptionKey)
    expect(row.defaultValue).toBe(fontScale.default)
    expect(row.atDefault).toBe(true)
  })

  it('knows when a value has moved off the default', () => {
    expect(explainSetting(motion, !(motion.default as boolean)).atDefault).toBe(false)
  })

  it('offers a preview only where one can be drawn', () => {
    expect(previewFor(fontScale)).toBe('text')
    expect(previewFor(motion)).toBe('motion')
    expect(previewFor(SETTINGS_REGISTRY.get('privacy.telemetry') as SettingDef)).toBe('none')
  })

  it('resets one setting to its default', () => {
    expect(resetOne(fontScale)).toBe(fontScale.default)
  })

  it('compares list values by content', () => {
    expect(sameValue(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameValue(['a'], ['a', 'b'])).toBe(false)
    expect(sameValue(true, ['true'])).toBe(false)
  })
})
