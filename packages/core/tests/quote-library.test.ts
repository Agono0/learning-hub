import { describe, expect, it } from 'vitest'
import { normaliseQuoteTags, quoteDuplicateKey } from '../src'

describe('normaliseQuoteTags', () => {
  it('trims, lowercases, drops empties and repeats, keeps order', () => {
    expect(normaliseQuoteTags([' Focus', 'focus', '', 'Deep  Work', 'FOCUS'])).toEqual([
      'focus',
      'deep  work',
    ])
  })
  it('treats missing input as no tags and leaves Arabic as written', () => {
    expect(normaliseQuoteTags(null)).toEqual([])
    expect(normaliseQuoteTags(undefined)).toEqual([])
    expect(normaliseQuoteTags(['الصبر', ' الصبر '])).toEqual(['الصبر'])
  })
})

describe('quoteDuplicateKey', () => {
  it('ignores case, edge spacing and runs of white space', () => {
    expect(quoteDuplicateKey('  Be   here ', 'A B')).toBe(quoteDuplicateKey('be here', 'a  b'))
    expect(quoteDuplicateKey('one', 'a')).not.toBe(quoteDuplicateKey('one', 'b'))
  })
})
