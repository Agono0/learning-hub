import { describe, expect, it } from 'vitest'
import {
  DEFAULT_READER_SETTINGS,
  isDefaultSettings,
  parseReaderSettings,
  serializeReaderSettings,
  withSetting,
} from '../src/reading/reader-settings'

describe('parseReaderSettings', () => {
  it('gives the defaults for nothing at all', () => {
    expect(parseReaderSettings(undefined)).toEqual(DEFAULT_READER_SETTINGS)
    expect(parseReaderSettings(null)).toEqual(DEFAULT_READER_SETTINGS)
    expect(parseReaderSettings('not json')).toEqual(DEFAULT_READER_SETTINGS)
  })

  it('reads a stored row', () => {
    const parsed = parseReaderSettings({
      fontId: 'amiri',
      sizeLevel: 4,
      lineHeight: 1.9,
      direction: 'rtl',
    })
    expect(parsed).toEqual({ fontId: 'amiri', sizeLevel: 4, lineHeight: 1.9, direction: 'rtl' })
  })

  it('falls back per field instead of resetting the panel', () => {
    const parsed = parseReaderSettings({
      fontId: 'amiri',
      sizeLevel: 'huge',
      direction: 'sideways',
    })
    expect(parsed.fontId).toBe('amiri')
    expect(parsed.sizeLevel).toBe(DEFAULT_READER_SETTINGS.sizeLevel)
    expect(parsed.direction).toBe('auto')
  })

  it('refuses a font that no longer exists', () => {
    expect(parseReaderSettings({ fontId: 'comic-sans' }).fontId).toBe(
      DEFAULT_READER_SETTINGS.fontId,
    )
  })

  it('keeps the size level inside the scale', () => {
    expect(parseReaderSettings({ sizeLevel: 99 }).sizeLevel).toBe(5)
    expect(parseReaderSettings({ sizeLevel: -4 }).sizeLevel).toBe(0)
  })

  it('keeps the line height inside the readable range', () => {
    expect(parseReaderSettings({ lineHeight: 0.5 }).lineHeight).toBe(1.4)
    expect(parseReaderSettings({ lineHeight: 9 }).lineHeight).toBe(2.2)
  })

  it('reads a JSON string as well as an object', () => {
    expect(parseReaderSettings('{"fontId":"amiri"}').fontId).toBe('amiri')
  })
})

describe('withSetting', () => {
  it('changes only the field that was touched', () => {
    const next = withSetting(DEFAULT_READER_SETTINGS, { sizeLevel: 5 })
    expect(next.sizeLevel).toBe(5)
    expect(next.fontId).toBe(DEFAULT_READER_SETTINGS.fontId)
    expect(next.direction).toBe('auto')
  })

  it('validates the change the same way a stored row is validated', () => {
    expect(withSetting(DEFAULT_READER_SETTINGS, { sizeLevel: 99 }).sizeLevel).toBe(5)
  })
})

describe('serializeReaderSettings', () => {
  it('round-trips through the stored form', () => {
    const settings = { ...DEFAULT_READER_SETTINGS, fontId: 'amiri', direction: 'rtl' as const }
    expect(parseReaderSettings(serializeReaderSettings(settings))).toEqual(settings)
  })
})

describe('isDefaultSettings', () => {
  it('knows the untouched panel', () => {
    expect(isDefaultSettings(DEFAULT_READER_SETTINGS)).toBe(true)
    expect(isDefaultSettings({ ...DEFAULT_READER_SETTINGS, sizeLevel: 5 })).toBe(false)
  })
})
