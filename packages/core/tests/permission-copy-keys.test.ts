import { describe, expect, it } from 'vitest'
import { PERMISSION_CATALOG } from '../src/permissions/index'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

/**
 * Every key `usePermissionCopy` can ask for, derived from the catalog itself.
 *
 * Why this test exists. The panel composes its sentences from the catalog and falls back to the
 * English source string when the key is absent (`apps/web/src/lib/permission-copy.ts`), which reads
 * correctly in English and silently guarantees English inside every other locale. Nothing looked
 * broken: the nudge was keyed, only the impact phrases it interpolates were not, so an Arabic
 * reader got an Arabic frame around an English sentence. The lane is registered whole by
 * `apps/web/src/lib/lib-lane-catalogs.ts`, so the generated subset carries none of these keys and
 * the subset check cannot see a gap here either.
 *
 * A key added to `PERMISSION_CATALOG` and not to the catalogs now fails here instead of shipping as
 * English on an Arabic screen.
 */
function wantedKeys(): string[] {
  const keys: string[] = []
  for (const [id, def] of Object.entries(PERMISSION_CATALOG)) {
    keys.push(`permission.${id}.title`, `permission.${id}.summary`)
    def.deniedImpact.forEach((_, i) => keys.push(`permission.${id}.denied.${i}`))
    def.enables.forEach((_, i) => keys.push(`permission.${id}.enable.${i}`))
    for (const [platform, steps] of Object.entries(def.grantSteps)) {
      ;(steps ?? []).forEach((_, i) => keys.push(`permission.${id}.step.${platform}.${i}`))
    }
  }
  return keys
}

/**
 * Keys whose Arabic value is legitimately the same string as its English twin, by name.
 *
 * Empty today: every key the panel can ask for is translated. Add a key here only when the value
 * itself is language-neutral, and say why on the line above it.
 */
const IDENTICAL_BY_DESIGN = new Set<string>([])

describe('permission copy', () => {
  it('has a catalog entry in both locales for every key the panel can ask for', () => {
    const keys = wantedKeys()
    expect(keys.length).toBeGreaterThan(0)
    expect(keys.filter((k) => en[k] === undefined)).toEqual([])
    expect(keys.filter((k) => ar[k] === undefined)).toEqual([])
  })

  it('keeps the English values identical to the source strings the fallback would use', () => {
    // A catalog that drifts from the source makes the same sentence read two ways depending on
    // whether the key resolved, which is the sort of difference nobody notices until a screenshot.
    const drift: string[] = []
    for (const [id, def] of Object.entries(PERMISSION_CATALOG)) {
      if (en[`permission.${id}.summary`] !== def.summary) drift.push(`permission.${id}.summary`)
      def.deniedImpact.forEach((v, i) => {
        if (en[`permission.${id}.denied.${i}`] !== v) drift.push(`permission.${id}.denied.${i}`)
      })
      def.enables.forEach((v, i) => {
        if (en[`permission.${id}.enable.${i}`] !== v) drift.push(`permission.${id}.enable.${i}`)
      })
      for (const [platform, steps] of Object.entries(def.grantSteps)) {
        ;(steps ?? []).forEach((v, i) => {
          const key = `permission.${id}.step.${platform}.${i}`
          if (en[key] !== v) drift.push(key)
        })
      }
    }
    expect(drift).toEqual([])
  })

  it('does not leave an Arabic value identical to its English twin', () => {
    // An untranslated string copied across looks like a filled key and reads as English on the page.
    // Every wanted key is compared, steps included, and the comparison stays exact: a value that is
    // legitimately the same in both languages (a brand, an acronym, a bare number) is named in
    // IDENTICAL_BY_DESIGN instead, because a loosened comparison stops catching the case it was
    // written for. Nothing is named today, so every key must differ.
    const same = wantedKeys().filter((k) => !IDENTICAL_BY_DESIGN.has(k) && ar[k] === en[k])
    expect(same).toEqual([])
  })
})
