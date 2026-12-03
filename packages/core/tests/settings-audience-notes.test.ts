/**
 * Audience notes (SET-007): a setting that affects someone other than the
 * learner says who, and the sentence exists in both languages.
 *
 * The tag itself is applied by hand, by reading each definition. Nothing here
 * detects a setting that affects other people and was never tagged: that is the
 * limit of this pass, and the reason the expected list is written out below. If
 * a def gains a note, this test fails until the list is updated, so the copy
 * and the list cannot drift apart silently.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n/index'
import { SETTINGS_REGISTRY } from '../src/settings/registry'

const defs = [...SETTINGS_REGISTRY.values()]
const tagged = defs.filter((d) => d.audienceNote)

/** The defs tagged in this pass. Adding one means adding its copy and this id. */
const EXPECTED = [
  'discovery.stealth',
  'focus.shared.enabled',
  'focus.shared.hide-title',
  'language.numerals',
  'privacy.network.blocked',
]

describe('audience notes', () => {
  it('are on exactly the defs this pass tagged', () => {
    expect(tagged.map((d) => d.id).sort()).toEqual(EXPECTED)
  })

  it('have copy in English and Arabic, checked together', () => {
    for (const def of tagged) {
      const key = def.audienceNote as string
      expect(key.length, def.id).toBeGreaterThan(0)
      // Both locales in one assertion: a test per locale is the one that gets
      // deleted when the Arabic is skipped.
      for (const locale of ['en', 'ar'] as const) {
        const text = CATALOGS[locale][key]
        expect(text, `${def.id} has no ${locale} audience note`).toBeTruthy()
        expect(text.trim().length, `${def.id} ${locale}`).toBeGreaterThan(0)
      }
    }
  })

  it('says something the row description does not already say', () => {
    for (const def of tagged) {
      for (const locale of ['en', 'ar'] as const) {
        const note = CATALOGS[locale][def.audienceNote as string]
        const description = CATALOGS[locale][def.descriptionKey]
        expect(note).not.toBe(description)
      }
    }
  })
})
