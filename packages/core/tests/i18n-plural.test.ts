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

  it('accepts a bare word as a select case, because a select is not a count', () => {
    // ICU's select resolves the case by string, and `formatMessage` falls back to `other`, so a
    // case name like `none` is legitimate and the CLDR categories do not apply to it (#7016).
    expect(validateMessage('en', '{pass, select, none {no mark} other {a mark}}')).toEqual([])
    expect(validateMessage('ar', '{pass, select, none {بلا علامة} other {علامة}}')).toEqual([])
    expect(validateMessage('en', '{pass, select, other {a mark}}')).toEqual([])
    // The rest of the rule still holds: `other` is required, and a case has to be a bare word.
    expect(validateMessage('en', '{pass, select, none {x}}')).toEqual([
      'select pass has no other case',
    ])
    expect(validateMessage('en', '{pass, select, no.way {x} other {y}}')).toEqual([
      'select pass has unknown case no.way',
    ])
    // A plural is unchanged: a word that is not a category is still refused.
    expect(validateMessage('en', '{n, plural, none {a} other {b}}')).toEqual([
      'plural n has unknown case none',
    ])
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
})
