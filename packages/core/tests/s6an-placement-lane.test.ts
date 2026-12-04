/** The S6-AN placement lane: both languages carry the same keys, and no key is already taken. */
import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/catalogs/lanes/s6an-placement'
import { ar } from '../src/i18n/catalogs/lanes/s6an-placement.ar'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { PLACEMENT_RESULT_NOTES } from '../src/courses'

describe('s6an-placement lane', () => {
  it('has the same keys in English and Arabic and no empty string', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const value of [...Object.values(en), ...Object.values(ar)])
      expect(value.trim()).not.toBe('')
  })

  it('keeps the same placeholders in both languages', () => {
    const slots = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(',')
    for (const key of Object.keys(en)) expect(slots(ar[key]!), key).toBe(slots(en[key]!))
  })

  it('does not redefine a key another lane already owns', () => {
    const taken = new Set<string>()
    for (const [name, lane] of Object.entries(LANE_FILES)) {
      if (name === 's6an-placement') continue
      for (const key of Object.keys(lane.en)) taken.add(key)
    }
    for (const key of Object.keys(en)) expect(taken.has(key), key).toBe(false)
  })

  it('says every statement a result page must make (rule 4) in both languages', () => {
    for (const key of PLACEMENT_RESULT_NOTES) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
  })
})
