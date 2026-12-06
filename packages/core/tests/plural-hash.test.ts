import { describe, expect, it } from 'vitest'
import { formatMessage } from '../src/i18n/plural'
import { lintMessage } from '../src/i18n/message-lint'

describe('a literal # inside a plural block', () => {
  it('renders the tag and not the count', () => {
    expect(
      formatMessage('{n, plural, one {#{tag} cap} other {#{tag} caps}}', { n: 1, tag: 'x' }, 'en'),
    ).toBe('#x cap')
    expect(
      formatMessage('{n, plural, one {#{tag} cap} other {#{tag} caps}}', { n: 3, tag: 'x' }, 'en'),
    ).toBe('#x caps')
  })

  it('still renders the count for a bare #', () => {
    expect(formatMessage('{n, plural, one {# item} other {# items}}', { n: 3 }, 'en')).toBe(
      '3 items',
    )
    expect(formatMessage('{n, plural, one {# item} other {# items}}', { n: 1 }, 'en')).toBe(
      '1 item',
    )
  })

  it('leaves a # outside the block alone, which is where the catalog strings put theirs', () => {
    expect(
      formatMessage('#{tag} {n, plural, one {# cap} other {# caps}}', { n: 2, tag: 'x' }, 'en'),
    ).toBe('#x 2 caps')
  })

  it('is reported by the lint, naming the construct', () => {
    const issues = lintMessage('en', '{n, plural, one {#{tag} cap} other {#{tag} caps}}')
    const hash = issues.filter((i) => i.rule === 'hash')
    expect(hash).toHaveLength(1)
    expect(hash[0]?.severity).toBe('error')
    expect(hash[0]?.message).toContain('literal # before a placeholder')
    expect(hash[0]?.message).toContain('n plural block')
  })

  it('is not reported when the hash sits outside the block', () => {
    expect(
      lintMessage('en', '#{tag} {n, plural, one {# cap} other {# caps}}').filter(
        (i) => i.rule === 'hash',
      ),
    ).toHaveLength(0)
  })
})
