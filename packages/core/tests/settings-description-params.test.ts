import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { INSTANCE_NAME_MAX_CHARS } from '../src/local-sync/settings'
import { buildSettingsSearchIndex } from '../src/i18n/settings-search'
import { SETTINGS_REGISTRY, settingDescription } from '../src/settings/registry'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); this case asserts the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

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
    expect(text).toContain(`حتى ${iso(INSTANCE_NAME_MAX_CHARS)} حرفًا`)
    expect(text).not.toContain('{max}')
  })

  it('indexes the resolved description for search, with the number and no literal placeholder', () => {
    const entry = buildSettingsSearchIndex([def]).find((e) => e.id === 'discovery.instance-name')!
    expect(entry.haystack).toContain(String(INSTANCE_NAME_MAX_CHARS))
    expect(entry.haystack).not.toContain('{max}')
    expect(entry.haystack).not.toContain('max}')
  })

  it('leaves no registered setting with an unresolved placeholder in its search text', () => {
    const bad = buildSettingsSearchIndex(SETTINGS_REGISTRY.values()).filter((e) =>
      /\{\w+\}/.test(e.haystack),
    )
    expect(bad.map((e) => e.id)).toEqual([])
  })
})
