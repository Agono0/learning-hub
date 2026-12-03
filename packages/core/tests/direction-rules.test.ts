import { describe, expect, it } from 'vitest'
import {
  ICON_MIRROR,
  autoDirection,
  blockDirAttribute,
  iconMirrors,
  iconTransform,
  interpolateIsolated,
  isNumberRun,
  localeDefaultNumerals,
  numberRunDirection,
  parseTypedNumber,
  shortcutMatches,
  toDisplayNumerals,
  toWesternNumerals,
  unflaggedIcons,
} from '../src/i18n/direction-rules'

describe('mixed-direction text (LAN-003)', () => {
  const cases: [string, 'ltr' | 'rtl'][] = [
    ['مرحبا بالعالم', 'rtl'],
    ['Hello world', 'ltr'],
    ['123 مرحبا', 'rtl'],
    ['123 hello', 'ltr'],
    ['!؟ مرحبا', 'rtl'],
    ['https://example.com/ar مرحبا', 'ltr'],
    ['  \u2068مرحبا', 'rtl'],
    ['٣٤٥', 'ltr'],
    ['', 'ltr'],
    ['كَتَبَ', 'rtl'],
  ]
  for (const [text, dir] of cases) {
    it(`first strong letter of ${JSON.stringify(text)} is ${dir}`, () => {
      expect(autoDirection(text)).toBe(dir)
    })
  }

  it('text with no strong letter takes the fallback', () => {
    expect(autoDirection('12 + 3', 'rtl')).toBe('rtl')
  })

  it('a block is auto unless the user forces a direction', () => {
    expect(blockDirAttribute(undefined)).toBe('auto')
    expect(blockDirAttribute('weird')).toBe('auto')
    expect(blockDirAttribute('rtl')).toBe('rtl')
    expect(blockDirAttribute('ltr')).toBe('ltr')
  })

  it('wraps every interpolated value in an isolate', () => {
    const out = interpolateIsolated('أكملت {count} من {name}', { count: 3, name: 'Learning HUB' })
    expect(out).toBe('أكملت \u20683\u2069 من \u2068Learning HUB\u2069')
  })

  it('leaves an unknown slot as written', () => {
    expect(interpolateIsolated('hi {who}', {})).toBe('hi {who}')
  })

  it('numbers run left to right inside right-to-left text', () => {
    expect(numberRunDirection('rtl')).toBe('ltr')
    expect(isNumberRun('١٢٫٥')).toBe(true)
    expect(isNumberRun('12:30')).toBe(true)
    expect(isNumberRun('12 كتب')).toBe(false)
    expect(isNumberRun('')).toBe(false)
  })
})

describe('icon mirroring (LAN-004)', () => {
  it('directional icons mirror only in right-to-left', () => {
    for (const name of [
      'back',
      'forward',
      'chevron-left',
      'chevron-right',
      'undo',
      'redo',
      'progress-bar',
    ]) {
      expect(iconMirrors(name, 'rtl')).toBe(true)
      expect(iconMirrors(name, 'ltr')).toBe(false)
      expect(iconTransform(name, 'rtl')).toBe('scaleX(-1)')
      expect(iconTransform(name, 'ltr')).toBeUndefined()
    }
  })

  it('symmetric icons and asymmetric objects never mirror', () => {
    for (const name of ['play', 'clock', 'check', 'star', 'hand-writing', 'step-badge']) {
      expect(iconMirrors(name, 'rtl')).toBe(false)
      expect(iconTransform(name, 'rtl')).toBeUndefined()
    }
  })

  it('the build check lists every unflagged icon', () => {
    expect(unflaggedIcons(Object.keys(ICON_MIRROR))).toEqual([])
    expect(unflaggedIcons(['back', 'brand-new-icon', 'other'])).toEqual(['brand-new-icon', 'other'])
  })

  it('an unflagged icon does not mirror', () => {
    expect(iconMirrors('brand-new-icon', 'rtl')).toBe(false)
  })
})

describe('shortcuts follow physical keys (LAN-005)', () => {
  it('fires on the same code under an Arabic layout', () => {
    expect(
      shortcutMatches({ code: 'KeyK', key: 'ن', ctrlKey: true }, { code: 'KeyK', modifier: true }),
    ).toBe(true)
    expect(
      shortcutMatches({ code: 'KeyK', key: 'k', ctrlKey: true }, { code: 'KeyK', modifier: true }),
    ).toBe(true)
  })

  it('does not fire on another physical key', () => {
    expect(
      shortcutMatches({ code: 'KeyJ', key: 'k', ctrlKey: true }, { code: 'KeyK', modifier: true }),
    ).toBe(false)
  })

  it('a modifier shortcut needs its modifier', () => {
    expect(shortcutMatches({ code: 'KeyK' }, { code: 'KeyK', modifier: true })).toBe(false)
  })

  it('a bare key is ignored while an input method composes', () => {
    expect(shortcutMatches({ code: 'KeyK', isComposing: true }, { code: 'KeyK' })).toBe(false)
    expect(shortcutMatches({ code: 'KeyK', isComposing: false }, { code: 'KeyK' })).toBe(true)
  })

  it('a modified shortcut still fires while composing', () => {
    expect(
      shortcutMatches(
        { code: 'KeyK', isComposing: true, metaKey: true },
        { code: 'KeyK', modifier: true },
      ),
    ).toBe(true)
  })
})

describe('numeral system choice (LAN-006)', () => {
  it('country locales start Arabic-Indic and bare ar starts Western', () => {
    expect(localeDefaultNumerals('ar-EG')).toBe('arab')
    expect(localeDefaultNumerals('ar-SA')).toBe('arab')
    expect(localeDefaultNumerals('ar_eg')).toBe('arab')
    expect(localeDefaultNumerals('ar')).toBe('latn')
    expect(localeDefaultNumerals('en')).toBe('latn')
    expect(localeDefaultNumerals('ar-AE')).toBe('latn')
  })

  it('renders Arabic-Indic digits and the Arabic decimal separator', () => {
    expect(toDisplayNumerals('2024', 'arab')).toBe('٢٠٢٤')
    expect(toDisplayNumerals('3.5', 'arab')).toBe('٣٫٥')
    expect(toDisplayNumerals('v1.2 beta', 'arab')).toBe('v١٫٢ beta')
    expect(toDisplayNumerals('end.', 'arab')).toBe('end.')
  })

  it('Western rendering returns the text unchanged', () => {
    expect(toDisplayNumerals('2024', 'latn')).toBe('2024')
  })

  it('stored values stay Western after a round trip', () => {
    const stored = '1234.5'
    const shown = toDisplayNumerals(stored, 'arab')
    expect(stored).toBe('1234.5')
    expect(toWesternNumerals(shown.replace('٫', '.'))).toBe(stored)
  })

  const typed: [string, number | null][] = [
    ['123', 123],
    ['١٢٣', 123],
    ['۱۲۳', 123],
    ['١٢٫٥', 12.5],
    ['3.5', 3.5],
    ['١٬٢٣٤', 1234],
    ['1,234.5', 1234.5],
    ['-7', -7],
    ['\u22127', -7],
    ['  ٤٢  ', 42],
    ['\u200f١٢', 12],
    ['', null],
    ['abc', null],
    ['12abc', null],
    ['1,23', null],
    ['--1', null],
  ]
  for (const [text, value] of typed) {
    it(`parses ${JSON.stringify(text)} as ${value}`, () => {
      expect(parseTypedNumber(text)).toBe(value)
    })
  }
})
