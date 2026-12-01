import { describe, expect, it } from 'vitest'
import {
  annotationHasSearchableText,
  groupResults,
  kindLabel,
  matchedFieldLabel,
  reachableHits,
  wordMatches,
  type SearchHit,
} from '../src/search/library'

function hit(over: Partial<SearchHit> = {}): SearchHit {
  return {
    kind: 'document',
    id: 'd1',
    documentId: 'doc-1',
    title: 'Deep Work',
    text: 'a body',
    ...over,
  }
}

describe('library search coverage (LSR-001)', () => {
  it('groups by kind in a fixed order and leaves empty groups out', () => {
    const groups = groupResults([
      hit({ kind: 'ink', id: 'i1', recognized: true }),
      hit({ kind: 'document', id: 'd1' }),
      hit({ kind: 'highlight', id: 'h1' }),
    ])
    expect(groups.map((g) => g.kind)).toEqual(['document', 'highlight', 'ink'])
    expect(kindLabel('ink')).toBe('l6.search.kind.ink')
  })

  it('a document result says which field matched', () => {
    expect(matchedFieldLabel(hit({ matchedField: 'title' }))).toBe('l6.search.matched.title')
    expect(matchedFieldLabel(hit({ matchedField: 'author' }))).toBe('l6.search.matched.author')
    expect(matchedFieldLabel(hit({ kind: 'highlight', matchedField: 'body' }))).toBeNull()
  })

  it('a result the reader cannot open never reaches the screen', () => {
    const hits = [hit({ id: 'ok' }), hit({ id: 'gone', unreachable: true })]
    expect(reachableHits(hits).map((h) => h.id)).toEqual(['ok'])
    expect(groupResults(hits)[0]?.hits).toHaveLength(1)
  })

  it('a drawing with no text is never matched by a text search', () => {
    expect(annotationHasSearchableText({ text: null })).toBe(false)
    expect(annotationHasSearchableText({ text: '   ' })).toBe(false)
    expect(annotationHasSearchableText({ text: 'see this' })).toBe(true)
  })

  it('whole words by default, prefixes only with a wildcard', () => {
    expect(wordMatches('neural network', 'neural')).toBe(true)
    expect(wordMatches('neuralgia', 'neural')).toBe(false)
    expect(wordMatches('neuralgia', 'neur*')).toBe(true)
    expect(wordMatches('كتاب جديد', 'كتاب')).toBe(true)
    expect(wordMatches('كتابي', 'كتاب')).toBe(false)
  })
})
