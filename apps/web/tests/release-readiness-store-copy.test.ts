import { describe, expect, it } from 'vitest'
import { STORE_CHECKLIST } from '@learning-hub/core/release/index'
import { RELEASE_COPY, STORE_ITEM_IDS } from '@/components/release-readiness-copy'

describe('release readiness store checklist words', () => {
  it('has a title and a requirement in both languages for every core checklist item', () => {
    expect([...STORE_ITEM_IDS].sort()).toEqual(STORE_CHECKLIST.map((i) => i.id).sort())
    for (const lang of ['en', 'ar'] as const)
      for (const item of STORE_CHECKLIST) {
        const copy = RELEASE_COPY[lang] as Record<string, string>
        expect(copy[`store.${item.id}.title`], `${lang} title ${item.id}`).toBeTruthy()
        expect(copy[`store.${item.id}.requirement`], `${lang} requirement ${item.id}`).toBeTruthy()
      }
  })

  it('English matches the core requirement text, so the two cannot drift', () => {
    for (const item of STORE_CHECKLIST)
      expect((RELEASE_COPY.en as Record<string, string>)[`store.${item.id}.requirement`]).toBe(
        item.requirement,
      )
  })

  it('the Arabic half has Arabic letters and no id-style slugs', () => {
    for (const item of STORE_CHECKLIST) {
      const copy = RELEASE_COPY.ar as Record<string, string>
      expect(copy[`store.${item.id}.title`]).toMatch(/[\u0600-\u06FF]/)
      expect(copy[`store.${item.id}.requirement`]).toMatch(/[\u0600-\u06FF]/)
      expect(copy[`store.${item.id}.title`]).not.toContain('-')
    }
  })
})
