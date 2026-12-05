import { describe, expect, it } from 'vitest'
import { formatMessage } from '../src/i18n/plural'

/**
 * A literal hash in front of a placeholder is a label, not the counted number.
 *
 * The parser splits `#{id}` into a text piece ending in `#` and an arg piece, so the renderer
 * has to decide from the neighbouring piece rather than from the characters after the hash.
 * Before the change these strings printed the count into the label ("1X7" instead of "X7").
 */
describe('a hash that runs into a placeholder', () => {
  it('keeps the label and still writes the counted number', () => {
    const template = '{n, plural, one {#{id} · # card} other {#{id} · # cards}}'
    expect(formatMessage(template, { n: 1, id: 'X7' }, 'en')).toBe('X7 · 1 card')
    expect(formatMessage(template, { n: 4, id: 'X7' }, 'en')).toBe('X7 · 4 cards')
  })

  it('keeps a tag name intact in the capture lane message that surfaced it', () => {
    const template =
      '{n, plural, zero {لا لقطات تحمل الوسم #{tag}.} one {إزالة الوسم #{tag} من لقطة واحدة؟} other {إزالة الوسم #{tag} من # لقطة؟}}'
    expect(formatMessage(template, { n: 0, tag: 'طبيعة' }, 'ar')).toBe(
      'لا لقطات تحمل الوسم #طبيعة.',
    )
    expect(formatMessage(template, { n: 1, tag: 'طبيعة' }, 'ar')).toBe(
      'إزالة الوسم #طبيعة من لقطة واحدة؟',
    )
    expect(formatMessage(template, { n: 3, tag: 'طبيعة' }, 'ar')).toBe(
      'إزالة الوسم #طبيعة من 3 لقطة؟',
    )
  })

  it('still writes the number for a hash that stands alone', () => {
    expect(formatMessage('{n, plural, other {# left}}', { n: 3 }, 'en')).toBe('3 left')
  })

  it('still writes the number for a hash with a space before a placeholder', () => {
    expect(formatMessage('{n, plural, other {# {count} items}}', { n: 2, count: 9 }, 'en')).toBe(
      '2 9 items',
    )
  })
})
