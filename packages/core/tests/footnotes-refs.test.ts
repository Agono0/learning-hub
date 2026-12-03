import { describe, expect, it } from 'vitest'
import {
  LOOKUP_SERVICE,
  confirmDraft,
  linkToCitations,
  needsConfirm,
  parseReferenceLine,
  unparsed,
} from '../src/footnotes/refs'

describe('parsing stays local (FTR-004 rules 1 and 4)', () => {
  it('parses the parenthesised year shape', () => {
    const draft = parseReferenceLine('Khalidi, R. (2006). The iron cage. Beacon Press.')
    expect(draft.author).toBe('Khalidi, R.')
    expect(draft.year).toBe('2006')
    expect(draft.title).toBe('The iron cage')
    expect(draft.container).toBe('Beacon Press')
  })

  it('parses the trailing year shape', () => {
    const draft = parseReferenceLine('Ibn Khaldun. The Muqaddimah. Princeton, 1967.')
    expect(draft.author).toBe('Ibn Khaldun')
    expect(draft.title).toBe('The Muqaddimah')
    expect(draft.container).toBe('Princeton')
    expect(draft.year).toBe('1967')
  })

  it('uses no lookup service', () => {
    expect(LOOKUP_SERVICE).toBeNull()
  })
})

describe('the reader confirms (FTR-004 rules 2 and 5)', () => {
  it('asks for confirmation on a parsed entry and shows an unread one as text', () => {
    const parsed = parseReferenceLine('Khalidi, R. (2006). The iron cage. Beacon Press.')
    expect(needsConfirm(parsed)).toBe(true)
    expect(unparsed(parsed)).toBe(false)
    const raw = parseReferenceLine('a note I wrote about a book')
    expect(unparsed(raw)).toBe(true)
    expect(raw.raw).toBe('a note I wrote about a book')
  })

  it('keeps the reader correction over the parse, and an emptied field empty', () => {
    const draft = parseReferenceLine('Khalidi, R. (2006). The iron cage. Beacon Press.')
    const saved = confirmDraft('s1', draft, { year: '2007', container: null })
    expect(saved.year).toBe('2007')
    expect(saved.container).toBeNull()
    expect(saved.title).toBe('The iron cage')
  })
})

describe('links to citations (FTR-004 rule 3)', () => {
  it('deduplicates the citation ids it is given', () => {
    const record = confirmDraft('s1', parseReferenceLine('x'), {})
    expect(linkToCitations(record, ['c1', 'c1', 'c2'])).toEqual({
      recordId: 's1',
      citationIds: ['c1', 'c2'],
    })
  })
})
