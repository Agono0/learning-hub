import { describe, expect, it } from 'vitest'
import {
  BUILTIN_CONTENT_NAMES,
  CONTENT_NAME_MAX,
  contentName,
  contentNameReport,
} from '../src/ambient/content-names'
import { BUILTIN_SCENES } from '../src/ambient/builtin-scenes'

describe('bundled content names (AMB-956)', () => {
  it('gives every bundled scene an English and an Arabic name', () => {
    for (const scene of BUILTIN_SCENES) {
      const entry = BUILTIN_CONTENT_NAMES.find((item) => item.id === scene.id)
      expect(entry, scene.id).toBeTruthy()
      expect(entry?.en).toBe(scene.name)
      expect(entry?.ar?.trim()).toBeTruthy()
    }
  })

  it('shows the Arabic name for an Arabic locale and English otherwise', () => {
    expect(contentName('builtin-scene-rainy-cafe', 'ar')).toEqual({
      name: 'مقهى تحت المطر',
      translated: true,
    })
    expect(contentName('builtin-scene-rainy-cafe', 'ar-EG').translated).toBe(true)
    expect(contentName('builtin-scene-rainy-cafe', 'en')).toEqual({
      name: 'Rainy cafe',
      translated: false,
    })
  })

  it('falls back to English when a translation is missing', () => {
    const items = [{ id: 'x', en: 'Only English', ar: null }]
    expect(contentNameReport(items).missingArabic).toEqual(['x'])
    expect(contentName('x', 'ar')).toEqual({ name: '', translated: false })
  })

  it('keeps the id as the key, so a rename cannot break a binding', () => {
    const items = [{ id: 'builtin-scene-night-study', en: 'Night study', ar: 'دراسة ليلية' }]
    const report = contentNameReport(items)
    expect(report.missingArabic).toEqual([])
    expect(report.duplicates).toEqual([])
  })

  it('flags names over the picker limit in either language', () => {
    const long = 'x'.repeat(CONTENT_NAME_MAX + 1)
    expect(contentNameReport([{ id: 'a', en: long, ar: 'قصير' }]).tooLong).toEqual(['a'])
    expect(contentNameReport([{ id: 'b', en: 'short', ar: long }]).tooLong).toEqual(['b'])
    expect(contentNameReport([{ id: 'c', en: 'ok', ar: 'جيد' }]).tooLong).toEqual([])
  })

  it('flags a duplicated id instead of silently picking one', () => {
    const items = [
      { id: 'dup', en: 'One', ar: 'واحد' },
      { id: 'dup', en: 'Two', ar: 'اثنان' },
    ]
    expect(contentNameReport(items).duplicates).toEqual(['dup'])
  })
})
