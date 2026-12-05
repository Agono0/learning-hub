/**
 * The teaching screens look their words up by key. These tests hold the keys to the registry: the
 * English catalog repeats the registry's text word for word, every key a registry entry produces
 * exists in Arabic too, and each Arabic value is written in Arabic letters.
 */
import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/catalogs/lanes/tch-teaching'
import { ar } from '../src/i18n/catalogs/lanes/tch-teaching.ar'
import {
  profileCopyKey,
  rejectedCopyKey,
  resolvedValueKey,
  SYSTEM_COPY_FIELDS,
  systemCopyKey,
  REJECTED_APPROACHES,
  TEACHING_PROFILES,
  TEACHING_SYSTEMS,
} from '../src/teaching-systems'

const ARABIC_LETTERS = /[؀-ۿ]/
const KEY_SHAPE = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9_-]*)+$/

/** Every key the registry, profiles and rejected list can produce, with the English they carry. */
function registryCopy(): Array<{ key: string; english: string | null }> {
  const rows: Array<{ key: string; english: string | null }> = []
  for (const system of TEACHING_SYSTEMS) {
    for (const field of SYSTEM_COPY_FIELDS) {
      const value = system[field]
      rows.push({
        key: systemCopyKey(system.id, field),
        english: typeof value === 'string' ? value : null,
      })
    }
  }
  for (const approach of REJECTED_APPROACHES) {
    rows.push({ key: rejectedCopyKey(approach.id, 'label'), english: approach.label })
    rows.push({ key: rejectedCopyKey(approach.id, 'reason'), english: approach.reason })
  }
  for (const profile of TEACHING_PROFILES) {
    rows.push({ key: profileCopyKey(profile.id, 'label'), english: profile.label })
    rows.push({ key: profileCopyKey(profile.id, 'blurb'), english: profile.blurb })
  }
  return rows
}

describe('teaching copy keys', () => {
  it('builds keys in the shape the keys-used check reads', () => {
    for (const { key } of registryCopy()) {
      expect(key).toMatch(KEY_SHAPE)
    }
  })

  it('gives English the registry text, word for word, where the registry has a value', () => {
    for (const { key, english } of registryCopy()) {
      if (english === null) continue
      expect(en[key], key).toBe(english)
    }
  })

  it('has an Arabic value in Arabic letters for every key a registry entry produces', () => {
    for (const { key, english } of registryCopy()) {
      if (english === null) continue
      expect(ar[key], key).toBeTypeOf('string')
      expect(ar[key].length, key).toBeGreaterThan(0)
      expect(ar[key], key).toMatch(ARABIC_LETTERS)
    }
  })

  it('leaves no caveat key for a system whose caveat is null', () => {
    for (const system of TEACHING_SYSTEMS) {
      if (system.caveat !== null) continue
      expect(en[systemCopyKey(system.id, 'caveat')]).toBeUndefined()
      expect(ar[systemCopyKey(system.id, 'caveat')]).toBeUndefined()
    }
  })

  it('keeps the Arabic catalog key set equal to the English one', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })
})

describe('resolvedValueKey', () => {
  it('maps a word to its value key', () => {
    expect(resolvedValueKey('blocked')).toBe('tch.value.blocked')
    expect(resolvedValueKey('interleaved')).toBe('tch.value.interleaved')
    expect(resolvedValueKey('auto')).toBe('tch.value.auto')
  })

  it('maps yes and no to their keys', () => {
    expect(resolvedValueKey(true)).toBe('tch.value.yes')
    expect(resolvedValueKey(false)).toBe('tch.value.no')
  })

  it('maps nothing set to the unset key', () => {
    expect(resolvedValueKey(null)).toBe('tch.value.unset')
    expect(resolvedValueKey(undefined)).toBe('tch.value.unset')
  })

  it('returns no key for a number, which is shown as its digits', () => {
    expect(resolvedValueKey(20)).toBeNull()
    expect(resolvedValueKey(0.85)).toBeNull()
  })

  it('has an English and an Arabic value for every value key it can produce', () => {
    for (const value of ['blocked', 'interleaved', 'auto']) {
      const key = resolvedValueKey(value) as string
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toMatch(ARABIC_LETTERS)
    }
    for (const key of ['tch.value.yes', 'tch.value.no', 'tch.value.unset']) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toMatch(ARABIC_LETTERS)
    }
  })
})
