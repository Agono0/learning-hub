/**
 * Every noun a failure names is a key in both locales, and the gate fires for it
 * (apps/web/src/lib/failure-words.ts:11-13).
 *
 * The `what` prop was a raw English phrase on 21 mounts, so those pages printed an
 * English noun inside a translated frame - or, before #3568, an English sentence
 * with a translated retry button beside it. A key is what makes the whole sentence
 * speak one language, and the gate only fires when `what` is a key.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'
import { isCatalogKey, localizedFailureWords } from '@/lib/failure-words'

const offline = Object.assign(new Error('nope'), { code: 'offline' })
const keys = Object.keys(en)

describe('failure.what keys', () => {
  it('exist in both locales', () => {
    expect(Object.keys(ar).sort()).toEqual(keys.slice().sort())
  })

  it('are shaped like catalog keys, so the gate accepts them', () => {
    for (const key of keys) expect(isCatalogKey(key)).toBe(true)
  })

  it('make the whole sentence Arabic, noun included', () => {
    for (const key of keys) {
      const words = localizedFailureWords('load', offline, key, false, 'ar')
      expect(words, key).not.toBeNull()
      expect(words!.localized).toBe(true)
      expect(words!.title).toContain(ar[key])
      expect(words!.title).not.toContain(en[key])
    }
  })

  it('say nothing in Arabic that is still the English noun', () => {
    for (const key of keys) expect(ar[key]).not.toBe(en[key])
  })
})
