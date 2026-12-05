import { describe, expect, it } from 'vitest'
import { CATALOGS, SUPPORTED_LOCALES } from '../src/i18n/index'
import { SETTINGS_REGISTRY } from '../src/settings/registry'

/**
 * A settings label or description copied from English into Arabic passes every
 * existing check: the key exists, the value is non-empty, and the catalog key
 * sets match. It is still untranslated, and on the settings surface that is the
 * most visible English there is.
 *
 * The allowlist is for strings that are legitimately identical in both locales
 * (product names, format strings). It is empty today: all 57 registry settings
 * carry a real Arabic label and description.
 */
const IDENTICAL_BY_DESIGN = new Set<string>([])

describe('settings copy is translated, not copied (spec 13)', () => {
  it('has a registry to check', () => {
    expect(SETTINGS_REGISTRY.size).toBeGreaterThan(40)
  })

  it('no settings label or description is the English string in Arabic', () => {
    const copied: string[] = []
    for (const def of SETTINGS_REGISTRY.values()) {
      for (const key of [def.labelKey, def.descriptionKey]) {
        const en = CATALOGS.en[key]
        const ar = CATALOGS.ar[key]
        expect(en, `${def.id} en ${key}`).toBeTruthy()
        expect(ar, `${def.id} ar ${key}`).toBeTruthy()
        if (en === ar && !IDENTICAL_BY_DESIGN.has(key))
          copied.push(`${key}: Arabic is the English string (${en})`)
      }
    }
    expect(copied).toEqual([])
  })

  it('every locale resolves each settings key to something other than the key', () => {
    for (const def of SETTINGS_REGISTRY.values()) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(CATALOGS[locale][def.labelKey], `${def.id} ${locale}`).not.toBe(def.labelKey)
        expect(CATALOGS[locale][def.descriptionKey], `${def.id} ${locale}`).not.toBe(
          def.descriptionKey,
        )
      }
    }
  })
})
