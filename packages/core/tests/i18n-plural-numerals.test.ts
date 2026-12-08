import { describe, expect, it } from 'vitest'
import { CATALOGS, createTranslator, formatMessage, hasMessageBlock } from '../src/i18n/index'

// Arabic needs all six CLDR categories; English needs one/other (FMT-004).
const EN = '{count, plural, one {# card} other {# cards}}'
const AR =
  '{count, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}'

// An Arabic message isolates each value it interpolates by default (LAN-003 rule 2), so the
// numbers below are wrapped in FSI/PDI.
const iso = (text: string) => `\u2068${text}\u2069`

describe('a counted number renders through the app formatter (FMT-004, FMT-007, LAN-006)', () => {
  it('groups the number in both locales under the default preference', () => {
    // The registry default is `auto`, and auto follows the reader (#6352): an English
    // reader gets Western digits, an Arabic reader gets Arabic-Indic ones. Both are
    // grouped, each in its own locale's separator.
    expect(formatMessage(EN, { count: 5000 }, 'en', 'auto')).toBe('5,000 cards')
    expect(formatMessage(AR, { count: 5000 }, 'ar', 'auto')).toBe('٥٬٠٠٠ بطاقة')
    expect(formatMessage(EN, { count: 5000 }, 'en', 'latn')).toBe('5,000 cards')
  })

  it('renders Arabic-Indic digits for an explicit arab preference, in either language', () => {
    expect(formatMessage(AR, { count: 5000 }, 'ar', 'arab')).toBe('٥٬٠٠٠ بطاقة')
    expect(formatMessage(EN, { count: 5000 }, 'en', 'arab')).toBe('٥٬٠٠٠ cards')
  })

  it('formats an argument nested inside a plural branch, not only the count', () => {
    const tpl = '{n, plural, one {# of {total}} other {# of {total}}}'
    expect(formatMessage(tpl, { n: 5000, total: 9000 }, 'en', 'auto')).toBe('5,000 of 9,000')
  })

  it('does the same inside a select branch', () => {
    const tpl = '{g, select, male {{count} cards for him} other {{count} cards}}'
    expect(formatMessage(tpl, { g: 'male', count: 5000 }, 'en', 'auto')).toBe('5,000 cards for him')
    expect(formatMessage(tpl, { g: 'other', count: 5000 }, 'en', 'arab')).toBe('٥٬٠٠٠ cards')
  })

  it('does the same for selectordinal', () => {
    const tpl = '{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}'
    expect(formatMessage(tpl, { n: 5000 }, 'en', 'auto')).toBe('5,000th')
    expect(formatMessage(tpl, { n: 3 }, 'en', 'auto')).toBe('3rd')
  })

  it('leaves every flat catalog string byte-identical under every preference', () => {
    let checked = 0
    for (const locale of ['en', 'ar'] as const) {
      for (const [key, value] of Object.entries(CATALOGS[locale])) {
        // Anything the translator routes to formatMessage is a message, not a flat string.
        if (hasMessageBlock(value)) continue
        checked++
        for (const numerals of [undefined, 'auto', 'latn', 'arab'] as const) {
          expect(formatMessage(value, {}, locale, numerals), `${locale}:${key}`).toBe(value)
        }
      }
    }
    expect(checked).toBeGreaterThan(10000)
  })

  it('leaves the flat translator path exactly as it was', () => {
    const key = 'l11b.print.page'
    // No preference set: the flat path still uses String(), as it did before.
    expect(createTranslator('en', CATALOGS).t(key, { page: 5000, total: 9000 })).toBe(
      'page 5000 of 9000',
    )
    expect(
      createTranslator('en', CATALOGS, { numerals: 'latn' }).t(key, { page: 5000, total: 9000 }),
    ).toBe('page 5,000 of 9,000')
  })
})

describe('a flat template writes its numbers the way a block does (#7395)', () => {
  it('writes a numeric argument in the digits the reader asked for', () => {
    expect(formatMessage('{count} حرفًا', { count: 11 }, 'ar', 'arab')).toBe('١١ حرفًا')
    expect(formatMessage('{count} حرفًا', { count: 11 }, 'ar', 'latn')).toBe('11 حرفًا')
    expect(formatMessage('{count} letters', { count: 11 }, 'en', 'auto')).toBe('11 letters')
  })

  it('leaves a string argument exactly as the call site wrote it', () => {
    // A size, a version or a date the caller already formatted carries its own digits, and the
    // flat path must not touch them (#7395, requirement 3).
    expect(formatMessage('{size} من {count}', { size: '1MB', count: 3 }, 'ar', 'arab')).toBe(
      '1MB من ٣',
    )
  })

  it("uses the caller's own writer on the flat path, as it already did inside a block", () => {
    const brackets = (value: string | number) => (typeof value === 'number' ? `<${value}>` : value)
    expect(
      formatMessage('{n} of {total}', { n: 3, total: 12 }, 'en', null, undefined, brackets),
    ).toBe('<3> of <12>')
    expect(
      formatMessage(
        '{n} of {total, plural, one {# lesson} other {# lessons}}',
        { n: 3, total: 12 },
        'en',
        null,
        undefined,
        brackets,
      ),
    ).toBe('<3> of <12> lessons')
  })
})

describe('the plural path is indistinguishable from the flat path', () => {
  // The target state: the same number, the same numerals setting, the same string
  // whether the template holds a plural block or not.
  const catalog = {
    en: {
      flat: 'total {count} cards',
      block: '{count, plural, one {total # card} other {total # cards}}',
    },
    ar: {
      flat: 'المجموع {count} بطاقة',
      block:
        '{count, plural, zero {المجموع # بطاقة} one {المجموع # بطاقة} two {المجموع # بطاقة} few {المجموع # بطاقة} many {المجموع # بطاقة} other {المجموع # بطاقة}}',
    },
  }

  it('renders the same string flat and in a plural block, in both locales and both preferences', () => {
    for (const locale of ['en', 'ar']) {
      for (const numerals of ['auto', 'arab']) {
        const t = createTranslator(locale, catalog, { numerals })
        expect(t.t('block', { count: 5000 }), `${locale}/${numerals}`).toBe(
          t.t('flat', { count: 5000 }),
        )
      }
    }
  })
})

describe('a missing or non-number count renders a sentence instead of blanking a surface (#5891)', () => {
  // This block used to assert a throw. The throw escaped during render, so the same payload left
  // the Arabic page white while the English page rendered, and a course page with no recertification
  // total proved it. The reader now gets the sentence without its figure, and the call site that
  // knows the figure is missing can say so in words instead.
  it('never throws, and never prints a placeholder, a NaN or a bare #', () => {
    for (const [template, locale] of [
      [AR, 'ar'],
      [EN, 'en'],
    ] as const) {
      const odd: Record<string, string | number>[] = [{}, { count: Number.NaN }, { count: '5,000' }]
      for (const params of odd) {
        const out = formatMessage(template, params, locale, 'auto')
        const where = JSON.stringify({ locale, params })
        expect(typeof out).toBe('string')
        expect(out.trim().length, where).toBeGreaterThan(0)
        expect(out, where).not.toMatch(/NaN|undefined|\{count\}|#/)
      }
    }
  })

  it('still renders the number when the count is a number', () => {
    expect(formatMessage(EN, { count: 3 }, 'en', 'auto')).toBe('3 cards')
    expect(formatMessage(AR, { count: 3 }, 'ar', 'auto')).toBe('٣ بطاقات')
  })

  it('renders a pre-formatted string count as a sentence without the figure', () => {
    const { t } = createTranslator('en')
    const out = t('settings.language.preview.count', { count: '3' as unknown as number })
    expect(out.trim().length).toBeGreaterThan(0)
    expect(out).not.toMatch(/NaN|\{count\}/)
  })
})

describe('the print sheet numbers agree (the owner’s acceptance case)', () => {
  it('renders the footer page number and the header count in the same digits', () => {
    const arab = createTranslator('ar', CATALOGS, { numerals: 'arab' })
    expect(arab.t('l11b.print.page', { page: 1, total: 2 })).toBe(`صفحة ${iso('١')} من ${iso('٢')}`)
    expect(arab.t('l11b.print.count', { count: 8 })).toBe(`${iso('٨')} بطاقات`)

    // The default state of the product is `auto`, and for an Arabic reader auto follows the
    // reader (#6352), so the sheet agrees with the explicit choice rather than with Latin.
    const auto = createTranslator('ar', CATALOGS, { numerals: 'auto' })
    expect(auto.t('l11b.print.page', { page: 1, total: 2 })).toBe(`صفحة ${iso('١')} من ${iso('٢')}`)
    expect(auto.t('l11b.print.count', { count: 8 })).toBe(`${iso('٨')} بطاقات`)

    // An explicit Latin choice still wins over the reader's language, in both places, so the
    // sheet keeps agreeing when a reader asks for Western digits.
    const latn = createTranslator('ar', CATALOGS, { numerals: 'latn' })
    expect(latn.t('l11b.print.page', { page: 1, total: 2 })).toBe(`صفحة ${iso('1')} من ${iso('2')}`)
    expect(latn.t('l11b.print.count', { count: 8 })).toBe(`${iso('8')} بطاقات`)
  })
})
