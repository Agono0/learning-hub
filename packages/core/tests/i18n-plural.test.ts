import { describe, expect, it } from 'vitest'
import { createTranslator, formatMessage, pluralCategory, validateMessage } from '../src/i18n/index'

const AR_FULL =
  '{n, plural, zero {لا عناصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}}'

describe('plural messages (FMT-004, FMT-007)', () => {
  it('picks CLDR categories for English and Arabic', () => {
    expect(pluralCategory('en', 1)).toBe('one')
    expect(pluralCategory('en', 2)).toBe('other')
    const ar = [0, 1, 2, 3, 11, 100].map((n) => pluralCategory('ar', n))
    expect(ar).toEqual(['zero', 'one', 'two', 'few', 'many', 'other'])
  })

  it('renders English plurals with # and plain params', () => {
    const tpl = '{who} has {n, plural, one {# card} other {# cards}}'
    expect(formatMessage(tpl, { who: 'Sam', n: 1 }, 'en')).toBe('Sam has 1 card')
    expect(formatMessage(tpl, { who: 'Sam', n: 5 }, 'en')).toBe('Sam has 5 cards')
  })

  it('renders all six Arabic categories and exact matches', () => {
    const out = [0, 1, 2, 3, 11, 100].map((n) => formatMessage(AR_FULL, { n }, 'ar'))
    expect(out).toEqual(['لا عناصر', 'عنصر واحد', 'عنصران', '٣ عناصر', '١١ عنصرًا', '١٠٠ عنصر'])
    expect(formatMessage('{n, plural, =0 {none} one {one} other {many}}', { n: 0 }, 'en')).toBe(
      'none',
    )
  })

  it('leaves a literal hash in front of a placeholder alone (#2987)', () => {
    // `#{tag}` is how the catalogs write a tag label: the `#` is a hash and `{tag}` is the label.
    // The hash used to be replaced by the count, which printed "1verbs" into the label.
    const tpl = '{n, plural, one {# card tagged #{tag}} other {# cards tagged #{tag}}}'
    expect(formatMessage(tpl, { n: 1, tag: 'verbs' }, 'en')).toBe('1 card tagged #verbs')
    expect(formatMessage(tpl, { n: 4, tag: 'verbs' }, 'en')).toBe('4 cards tagged #verbs')
  })

  it('leaves missing params visible and bad templates unchanged', () => {
    expect(formatMessage('Hi {name}', {}, 'en')).toBe('Hi {name}')
    expect(formatMessage('{n, plural, one {x}', { n: 1 }, 'en')).toBe('{n, plural, one {x}')
  })

  it('validates: other is required, Arabic needs all six, unknown cases fail', () => {
    expect(validateMessage('en', '{n, plural, one {a} other {b}}')).toEqual([])
    expect(validateMessage('en', '{n, plural, one {a}}')).toEqual(['plural n has no other case'])
    expect(validateMessage('en', '{n, plural, other {b}, one {a}')).not.toEqual([])
    expect(validateMessage('en', '{n, plural, some {a} other {b}}')).toEqual([
      'plural n has unknown case some',
    ])
    expect(validateMessage('ar', AR_FULL)).toEqual([])
    expect(validateMessage('ar', '{n, plural, one {a} other {b}}')).toEqual([
      'plural n is missing zero',
      'plural n is missing two',
      'plural n is missing few',
      'plural n is missing many',
    ])
    expect(validateMessage('en', 'plain {name}')).toEqual([])
    expect(validateMessage('en', 'oops }')).toEqual(['unbalanced braces'])
  })

  it('validates a select block by its own keys, not as plural categories', () => {
    // A `select` picks its case from a value the caller passes, so `none` is a legal selector there
    // and the six CLDR categories do not apply. `cls.exam.subtitle` and `cls.exam.failed` both use
    // one, in both catalogs, and both are correct as written.
    const select = '{pass, select, none {} other { · pass with {pass}%}}'
    expect(validateMessage('en', select)).toEqual([])
    expect(validateMessage('ar', select)).toEqual([])
    expect(validateMessage('en', '{need, select, none {} other { — {need}% needed}}')).toEqual([])
    expect(validateMessage('en', '{kind, select, full {a} partial {b} other {c}}')).toEqual([])
    // A case name has to be a bare word. A dotted name is not a selector, so it is refused even
    // though the block itself is a select and its `other` case is present.
    expect(validateMessage('en', '{pass, select, no.way {x} other {y}}')).toEqual([
      'select pass has unknown case no.way',
    ])
  })

  it('still checks a plural and a selectordinal against the categories', () => {
    // The rule the select fix must not loosen: a block chosen by a number is chosen by a CLDR
    // category, so a category outside the six is a mistake there.
    expect(validateMessage('en', '{n, plural, none {a} other {b}}')).toEqual([
      'plural n has unknown case none',
    ])
    // The Arabic plural carries all six categories and still refuses `none`, so the rule is the
    // selector, not the locale.
    expect(
      validateMessage(
        'ar',
        '{n, plural, none {a} zero {z} one {o} two {t} few {f} many {m} other {b}}',
      ),
    ).toEqual(['plural n has unknown case none'])
    expect(validateMessage('en', '{n, selectordinal, some {a} other {b}}')).toEqual([
      'selectordinal n has unknown case some',
    ])
    expect(validateMessage('en', '{n, selectordinal, one {#st} other {#th}}')).toEqual([])
  })

  it('requires an other case on a select too', () => {
    // `other` is required on every block kind, select included: it is the case a caller's value
    // falls back to when nothing matches.
    expect(validateMessage('en', '{pass, select, none {no pass}}')).toEqual([
      'select pass has no other case',
    ])
    expect(validateMessage('ar', '{pass, select, none {لا نجاح}}')).toEqual([
      'select pass has no other case',
    ])
    expect(validateMessage('en', '{n, plural, one {a}}')).toEqual(['plural n has no other case'])
  })

  it('the translator renders plural templates and keeps plain ones as before', () => {
    const catalogs = {
      en: { a: '{n, plural, one {# item} other {# items}}', b: 'Hello {name}', c: '{x}' },
    }
    const { t } = createTranslator('en', catalogs)
    expect(t('a', { n: 1 })).toBe('1 item')
    expect(t('a', { n: 2 })).toBe('2 items')
    expect(t('b', { name: 'Sam' })).toBe('Hello Sam')
    expect(t('c', {})).toBe('{x}')
    expect(t('a')).toBe('{n, plural, one {# item} other {# items}}')
  })
  it('a select case is a bare word, and the rest of the select rule still holds', () => {
    // `select` resolves its case by string with `other` as the fallback, so a bare word is a
    // legitimate case (#7016); anything that is not a bare word is still refused, and `other` is
    // still required.
    expect(validateMessage('ar', '{pass, select, none {بلا علامة} other {علامة}}')).toEqual([])
    expect(validateMessage('en', '{pass, select, no.way {x} other {y}}')).toEqual([
      'select pass has unknown case no.way',
    ])
    expect(validateMessage('en', '{pass, select, none {x}}')).toEqual([
      'select pass has no other case',
    ])
  })

  it('accepts a comma between plural cases, and still refuses a case without a block', () => {
    const spaced = '{n, plural, zero {none} one {one} other {# items}}'
    const commaed = '{n, plural, =0 {none}, one {one}, other {# items}}'
    expect(validateMessage('en', spaced)).toEqual([])
    expect(validateMessage('en', commaed)).toEqual([])
    expect(formatMessage(commaed, { n: 0 }, 'en')).toBe('none')
    expect(formatMessage(commaed, { n: 4 }, 'en')).toBe('4 items')
    const arabic =
      '{n, plural, zero {لا عناصر}, one {عنصر واحد}, two {عنصران}, few {# عناصر}, many {# عنصرًا}, other {# عنصر}}'
    expect(validateMessage('ar', arabic)).toEqual([])
    // The comma is accepted; a case that is not a block is still refused, which is the half of this
    // that matters - a parser that accepts everything is worse than one that rejects too much.
    expect(validateMessage('en', '{n, plural, one {one} other}')).toEqual([
      'plural case without a block',
    ])
  })
})
