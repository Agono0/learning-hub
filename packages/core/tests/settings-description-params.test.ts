import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { INSTANCE_NAME_MAX_CHARS } from '../src/local-sync/settings'
import { SETTINGS_REGISTRY, settingDescription } from '../src/settings/registry'

describe('a setting description takes its numbers from descriptionParams', () => {
  const def = SETTINGS_REGISTRY.get('discovery.instance-name')!

  it('declares the instance-name limit as a param, not in the sentence', () => {
    expect(def.descriptionParams).toEqual({ max: INSTANCE_NAME_MAX_CHARS })
  })

  it('renders the English description with the limit filled in', () => {
    const { t } = createTranslator('en')
    const text = settingDescription(def, t)
    expect(text).toContain(`Up to ${INSTANCE_NAME_MAX_CHARS} characters`)
    expect(text).not.toContain('{max}')
  })

  it('renders the Arabic description with the limit and the accusative singular noun', () => {
    const { t } = createTranslator('ar')
    const text = settingDescription(def, t)
    expect(text).toContain(`حتى ${INSTANCE_NAME_MAX_CHARS} حرفًا`)
    expect(text).not.toContain('{max}')
  })
})
