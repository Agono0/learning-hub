import { describe, expect, it } from 'vitest'
import {
  MAX_QUERY_LENGTH,
  MAX_QUERY_TERMS,
  foldForSearch,
  noteMatchesQuery,
  parseNoteQuery,
  queryForProperty,
  queryForTag,
  queryTags,
  searchNotes,
  searchTagKeys,
  snippetFor,
  termToText,
  type SearchableNote,
} from '../src/note-system/search'

const notes: SearchableNote[] = [
  {
    id: 'n1',
    title: 'Meeting with Ada',
    text: 'Discuss the roadmap #project/alpha and budget.',
    properties: { status: 'open', rating: 4, due: '2026-11-30' },
    updatedAt: 30,
  },
  {
    id: 'n2',
    title: 'Book review',
    text: 'A good book. #reading/books',
    properties: { status: 'done', rating: 2, tags: ['archive'] },
    updatedAt: 20,
  },
  {
    id: 'n3',
    title: 'Roadmap',
    text: 'Plan for the quarter.\n```\n#not-a-tag\n```',
    properties: { status: 'open', due: '2027-01-15' },
    updatedAt: 10,
  },
  {
    id: 'n4',
    title: 'دراسة',
    text: 'ملاحظات عن الرياضيات #دراسة/رياضيات',
    properties: {},
    updatedAt: 5,
  },
]
const ids = (q: string) => searchNotes(notes, q).map((h) => h.id)

describe('parse', () => {
  it('reads each kind of term', () => {
    const q = parseNoteQuery(
      'road #a/b tag:c title:meet "two words" -skip -#x [status:done] -[rating>3]',
    )
    expect(q.terms.map((t) => t.kind)).toEqual([
      'word',
      'tag',
      'tag',
      'title',
      'phrase',
      'word',
      'tag',
      'property',
      'property',
    ])
    expect(q.terms[6]).toMatchObject({ negate: true, value: 'x' })
    expect(q.terms[8]).toMatchObject({ clause: { negate: true } })
    expect(q.truncated).toBe(false)
  })
  it('treats bad pieces as plain words', () => {
    expect(parseNoteQuery('[] [unclosed a').terms.map((t) => t.kind)).toEqual([
      'word',
      'word',
      'word',
    ])
    expect(parseNoteQuery('# alone').terms.map((t) => (t as { value: string }).value)).toEqual([
      '#',
      'alone',
    ])
    expect(parseNoteQuery('title:').terms[0]).toMatchObject({ kind: 'word' })
  })
  it('reads a quoted title', () => {
    expect(parseNoteQuery('title:"two words" x').terms[0]).toMatchObject({
      kind: 'title',
      value: 'two words',
    })
    expect(parseNoteQuery('title:"two words" x').terms).toHaveLength(2)
  })
  it('handles an unclosed phrase and a lone dash', () => {
    expect(parseNoteQuery('"open phrase').terms[0]).toMatchObject({
      kind: 'phrase',
      value: 'open phrase',
    })
    expect(parseNoteQuery('- a').terms.map((t) => t.kind)).toEqual(['word', 'word'])
    expect(parseNoteQuery('""').terms).toEqual([])
  })
  it('strips trailing punctuation from a tag', () => {
    expect(parseNoteQuery('#idea,').terms[0]).toMatchObject({ kind: 'tag', value: 'idea' })
  })
  it('caps length and term count', () => {
    expect(parseNoteQuery('x'.repeat(MAX_QUERY_LENGTH + 10)).truncated).toBe(true)
    const many = Array.from({ length: MAX_QUERY_TERMS + 5 }, (_, i) => `w${i}`).join(' ')
    const q = parseNoteQuery(many)
    expect(q.terms).toHaveLength(MAX_QUERY_TERMS)
    expect(q.truncated).toBe(true)
    expect(parseNoteQuery(undefined as unknown as string).terms).toEqual([])
  })
})

describe('matching', () => {
  it('matches words in title or text, ignoring case', () => {
    expect(ids('ROADMAP').sort()).toEqual(['n1', 'n3'])
    expect(ids('budget')).toEqual(['n1'])
    expect(ids('')).toHaveLength(4)
  })
  it('requires every term', () => {
    expect(ids('roadmap budget')).toEqual(['n1'])
    expect(ids('roadmap nothing')).toEqual([])
  })
  it('matches phrases and titles', () => {
    expect(ids('"the roadmap"')).toEqual(['n1'])
    expect(ids('"roadmap the"')).toEqual([])
    expect(ids('title:roadmap')).toEqual(['n3'])
    expect(ids('title:"book review"')).toEqual(['n2'])
  })
  it('excludes with a dash', () => {
    expect(ids('roadmap -budget')).toEqual(['n3'])
    expect(ids('-roadmap').sort()).toEqual(['n2', 'n4'])
  })
  it('matches tags with nesting, from text and property', () => {
    expect(ids('#project')).toEqual(['n1'])
    expect(ids('#project/alpha')).toEqual(['n1'])
    expect(ids('tag:reading')).toEqual(['n2'])
    expect(ids('#archive')).toEqual(['n2'])
    expect(ids('#proj')).toEqual([])
    expect(ids('#not-a-tag')).toEqual([])
    expect(ids('-#project').sort()).toEqual(['n2', 'n3', 'n4'])
    expect(ids('#دراسة')).toEqual(['n4'])
  })
  it('matches properties', () => {
    expect(ids('[status:open]').sort()).toEqual(['n1', 'n3'])
    expect(ids('[rating>3]')).toEqual(['n1'])
    expect(ids('[due<2027-01-01]')).toEqual(['n1'])
    expect(ids('-[status:open]').sort()).toEqual(['n2', 'n4'])
    expect(ids('[rating]').sort()).toEqual(['n1', 'n2'])
    expect(ids('[status:open] roadmap #project')).toEqual(['n1'])
  })
  it('folds Arabic marks and letter forms', () => {
    expect(foldForSearch('أحمد')).toBe(foldForSearch('احمد'))
    expect(foldForSearch('رِياضِيَّات')).toBe(foldForSearch('رياضيات'))
    expect(ids('ملاحظات')).toEqual(['n4'])
    expect(ids('الرِّياضيات')).toEqual(['n4'])
  })
  it('exposes tag keys and the matcher', () => {
    expect(searchTagKeys(notes[1]).sort()).toEqual(['archive', 'reading/books'])
    expect(noteMatchesQuery(notes[0], parseNoteQuery('#project'))).toBe(true)
    expect(noteMatchesQuery(notes[0], parseNoteQuery('#reading'))).toBe(false)
  })
})

describe('ordering and snippets', () => {
  it('puts title hits first, then the newest', () => {
    expect(searchNotes(notes, 'roadmap').map((h) => h.id)).toEqual(
      ['n3', 'n1'].sort((a, b) => (a === 'n3' ? -1 : 1)),
    )
    expect(searchNotes(notes, '[status:open]').map((h) => h.id)).toEqual(['n1', 'n3'])
  })
  it('limits the list', () => {
    expect(searchNotes(notes, '', [], 2)).toHaveLength(2)
    expect(searchNotes(notes, '', [], -1)).toHaveLength(0)
  })
  it('builds a snippet around the first word', () => {
    const long = 'a '.repeat(100) + 'needle ' + 'b '.repeat(100)
    const s = snippetFor(long, parseNoteQuery('needle'))
    expect(s.includes('needle')).toBe(true)
    expect(s.startsWith('…')).toBe(true)
    expect(s.endsWith('…')).toBe(true)
    expect(snippetFor('short text', parseNoteQuery('zzz'))).toBe('short text')
    expect(snippetFor('x'.repeat(500), parseNoteQuery('')).length).toBe(120)
  })
})

describe('building queries', () => {
  it('round trips terms to text', () => {
    const line = 'word "a phrase" title:"two words" -#x/y [status:done] -[rating>3] [due]'
    const text = parseNoteQuery(line).terms.map(termToText).join(' ')
    expect(text).toBe('word "a phrase" title:"two words" -#x/y [status:done] -[rating>3] [due]')
  })
  it('replaces the tag filter and keeps the rest', () => {
    expect(queryForTag('foo #old -#keep', 'New/Tag')).toBe('#new/tag foo -#keep')
    expect(queryForTag('', 'a')).toBe('#a')
    expect(queryTags(parseNoteQuery('#a -#b tag:c'))).toEqual(['a', 'c'])
  })
  it('replaces a clause on the same property', () => {
    expect(queryForProperty('foo [Status:open]', { name: 'status', op: ':', value: 'done' })).toBe(
      'foo [status:done]',
    )
    expect(queryForProperty('', { name: 'rating', op: '>', value: '3' })).toBe('[rating>3]')
    expect(queryForProperty('x', { name: 'due', op: 'exists', value: null })).toBe('x [due]')
  })
})
