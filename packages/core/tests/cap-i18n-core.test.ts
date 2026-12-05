import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/cap-i18n-core'
import { ar } from '../src/i18n/catalogs/lanes/cap-i18n-core.ar'
import {
  SHARE_MAX_BYTES,
  formatContainerSize,
  formatShareBytes,
  oversizeMessage,
} from '../src/capture/share-payload'
import { languageSource } from '../src/capture/share-performance'

const catalogs = { en, ar }
const tEn = createTranslator('en', catalogs, { grouping: false }).t
const tAr = createTranslator('ar', catalogs, { grouping: false }).t
const strip = (s: string) => s.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

describe('cap-i18n-core', () => {
  it('has the same keys in en and ar', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })
  it('oversize message', () => {
    expect(strip(oversizeMessage(tEn))).toBe(
      'The share is larger than 25 MB. It was refused, and a retry will not make it smaller.',
    )
    expect(strip(oversizeMessage(tAr, SHARE_MAX_BYTES))).toContain('أكبر من 25 ميغابايت')
  })
  it('share bytes', () => {
    expect(strip(formatShareBytes(tEn, 12))).toBe('12 B')
    expect(strip(formatShareBytes(tEn, 2048))).toBe('2 KB')
    expect(strip(formatShareBytes(tEn, 3 * 1024 * 1024))).toBe('3.0 MB')
    expect(strip(formatShareBytes(tAr, 12))).toBe('12 بايت')
    expect(strip(formatShareBytes(tAr, 2048))).toBe('2 كيلوبايت')
    expect(strip(formatShareBytes(tAr, 3 * 1024 * 1024))).toBe('3.0 ميغابايت')
  })
  it('container size', () => {
    expect(strip(formatContainerSize(tEn, 1536))).toBe('1.5 KB')
    expect(strip(formatContainerSize(tAr, 20 * 1024 * 1024))).toBe('20.0 ميغابايت')
    expect(strip(formatContainerSize(tEn, 5))).toBe('5 B')
  })
  it('language source', () => {
    expect(languageSource(tEn, true, 'ar')).toBe('account')
    expect(languageSource(tAr, true, 'ar')).toBe('الحساب')
    expect(languageSource(tAr, false, 'ar-EG')).toBe('ar-EG')
  })
})
