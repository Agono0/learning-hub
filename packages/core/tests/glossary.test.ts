import { describe, expect, it } from 'vitest'
import {
  addTerm,
  findTerm,
  glossaryCsv,
  glossaryMarkdown,
  onHighlightDeleted,
  reviewPairs,
  sortedTerms,
  termKey,
  type GlossaryTerm,
} from '../src/reading/glossary'

function term(over: Partial<GlossaryTerm> = {}): GlossaryTerm {
  return {
    id: 't1',
    documentId: 'doc-1',
    term: 'Entropy',
    definition: 'A measure of disorder.',
    highlightId: 'h1',
    addedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }
}

describe('glossary (CIT-004)', () => {
  it('Arabic diacritics fold for the comparison but the stored term keeps them', () => {
    const withDiacritics = term({ term: 'كِتَاب' })
    expect(termKey('كِتَاب')).toBe(termKey('كتاب'))
    expect(withDiacritics.term).toBe('كِتَاب')
    expect(findTerm([withDiacritics], 'doc-1', 'كتاب')?.id).toBe('t1')
  })

  it('terms are unique per document, not across documents', () => {
    const first = addTerm([], term())
    expect(first.duplicateOf).toBeNull()
    const again = addTerm(first.terms, term({ id: 't2', highlightId: 'h2' }))
    expect(again.terms).toHaveLength(1)
    expect(again.duplicateOf).toBe('t1')
    const otherDoc = addTerm(first.terms, term({ id: 't3', documentId: 'doc-2' }))
    expect(otherDoc.terms).toHaveLength(2)
    expect(otherDoc.duplicateOf).toBeNull()
  })

  it('sorts alphabetically inside each language, Latin first', () => {
    const sorted = sortedTerms([
      term({ id: 'ar', term: 'بيت' }),
      term({ id: 'b', term: 'Beta' }),
      term({ id: 'a', term: 'alpha' }),
    ])
    expect(sorted.map((t) => t.id)).toEqual(['a', 'b', 'ar'])
  })

  it('deleting a highlight asks about the term instead of deleting it', () => {
    const result = onHighlightDeleted([term(), term({ id: 't2', highlightId: 'h9' })], 'h1')
    expect(result.kept).toHaveLength(2)
    expect(result.askAbout.map((t) => t.id)).toEqual(['t1'])
  })

  it('feeds review pairs on request', () => {
    expect(reviewPairs([term()])).toEqual([{ front: 'Entropy', back: 'A measure of disorder.' }])
    expect(reviewPairs([term(), term({ id: 't2', term: 'Work' })], 1)).toHaveLength(1)
  })

  it('exports CSV with quoting and Markdown with the term in bold', () => {
    const awkward = term({ definition: 'Says "hi", then, a comma' })
    const csv = glossaryCsv([awkward])
    expect(csv.split('\n')[0]).toBe('term,definition,highlight,document')
    expect(csv).toContain('"Says ""hi"", then, a comma"')
    expect(glossaryMarkdown([term()])).toContain('- **Entropy** - A measure of disorder.')
    expect(glossaryMarkdown([])).toContain('No terms yet')
  })
})
