import { describe, expect, it } from 'vitest'
import { STORE_CHECKLIST } from '@learning-hub/core/release/index'
import {
  STORE_ITEM_IDS,
  en as releaseEn,
} from '@learning-hub/core/i18n/catalogs/lanes/release-readiness'
import { ar as releaseAr } from '@learning-hub/core/i18n/catalogs/lanes/release-readiness.ar'

describe('release readiness store checklist words', () => {
  it('has a title and a requirement in both languages for every core checklist item', () => {
    expect([...STORE_ITEM_IDS].sort()).toEqual(STORE_CHECKLIST.map((i) => i.id).sort())
    // The maps are typed by key union on purpose, so the lookup by a built key goes through the
    // same string index the panel's own `storeWords` uses.
    for (const [lang, copy] of [
      ['en', releaseEn as Record<string, string>],
      ['ar', releaseAr as Record<string, string>],
    ] as const)
      for (const item of STORE_CHECKLIST) {
        expect(copy[`release.store.${item.id}.title`], `${lang} title ${item.id}`).toBeTruthy()
        expect(
          copy[`release.store.${item.id}.requirement`],
          `${lang} requirement ${item.id}`,
        ).toBeTruthy()
      }
  })

  it('English matches the core requirement text, so the two cannot drift', () => {
    for (const item of STORE_CHECKLIST)
      expect((releaseEn as Record<string, string>)[`release.store.${item.id}.requirement`]).toBe(
        item.requirement,
      )
  })

  it('the Arabic half has Arabic letters and no id-style slugs', () => {
    for (const item of STORE_CHECKLIST) {
      const copy = releaseAr as Record<string, string>
      expect(copy[`release.store.${item.id}.title`]).toMatch(/[\u0600-\u06FF]/)
      expect(copy[`release.store.${item.id}.requirement`]).toMatch(/[\u0600-\u06FF]/)
      expect(copy[`release.store.${item.id}.title`]).not.toContain('-')
    }
  })
})
