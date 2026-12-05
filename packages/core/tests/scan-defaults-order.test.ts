import { describe, expect, it } from 'vitest'
import {
  addLanguage,
  moveLanguage,
  normalizeLanguages,
  removeLanguage,
  resolveScanDefaults,
} from '../src/capture/scan-defaults'

describe('scan defaults (CAP-17)', () => {
  it('keeps known languages once, in order', () => {
    expect(normalizeLanguages(['en', 'xx', 'en', 'ar'])).toEqual(['en', 'ar'])
    expect(normalizeLanguages('ar')).toEqual([])
  })
  it('adds, removes and moves', () => {
    expect(addLanguage(['en'], 'ar')).toEqual(['en', 'ar'])
    expect(addLanguage(['en'], 'en')).toEqual(['en'])
    expect(removeLanguage(['ar', 'en'], 'ar')).toEqual(['en'])
    expect(moveLanguage(['en', 'ar'], 'ar', -1)).toEqual(['ar', 'en'])
    expect(moveLanguage(['en', 'ar'], 'en', -1)).toEqual(['en', 'ar'])
  })
  it('opens with the first language, or mixed when none is listed', () => {
    const set = { languages: ['ar', 'en'], handwriting: false, keepImage: true }
    expect(resolveScanDefaults(set).language).toBe('ar')
    expect(resolveScanDefaults({ ...set, languages: [] }).language).toBe('mixed')
  })
  it('locks the image on for handwriting and carries the quality note', () => {
    const on = resolveScanDefaults({ languages: [], handwriting: true, keepImage: false })
    expect(on).toMatchObject({ keepImage: true, keepLocked: true })
    expect(on.qualityNote).toBe('capture.settings.handwritingLowerQuality')
    const off = resolveScanDefaults({ languages: [], handwriting: false, keepImage: false })
    expect(off).toMatchObject({ keepImage: false, keepLocked: false, qualityNote: null })
  })
})
