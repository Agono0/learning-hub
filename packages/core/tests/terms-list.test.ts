import { describe, expect, it } from 'vitest'
import {
  addTerm,
  brokenLinks,
  deleteTerm,
  editTerm,
  linkTerms,
  makeTerm,
  sortedTerms,
  termsForCourse,
  termsForDocument,
  unlinkTerms,
} from '../src/terms'

const NOW = '2026-12-02T00:00:00Z'

describe('TXM-001 term list', () => {
  it('adds a term with its anchor and definition', () => {
    const { terms, term, added } = addTerm(
      [],
      {
        term: 'retrieval practice',
        definition: 'Pulling an answer out of memory instead of rereading it.',
        documentId: 'doc-1',
        anchor: { start: 120, end: 138, quote: 'retrieval practice' },
      },
      NOW,
    )
    expect(added).toBe(true)
    expect(terms).toHaveLength(1)
    expect(term.anchor?.start).toBe(120)
    expect(term.documentId).toBe('doc-1')
  })

  it('adds the same term twice as one term, without overwriting the definition', () => {
    const first = addTerm([], { term: 'spacing', definition: 'first', documentId: 'doc-1' }, NOW)
    const second = addTerm(
      first.terms,
      { term: 'Spacing ', definition: 'second', documentId: 'doc-1' },
      NOW,
    )
    expect(second.added).toBe(false)
    expect(second.terms).toHaveLength(1)
    expect(second.term.definition).toBe('first')
  })

  it('keeps the same spelling in two documents as two terms', () => {
    const a = addTerm([], { term: 'spacing', documentId: 'doc-1' }, NOW)
    const b = addTerm(a.terms, { term: 'spacing', documentId: 'doc-2' }, NOW)
    expect(b.terms).toHaveLength(2)
    expect(b.term.id).not.toBe(a.term.id)
  })

  it('edits a term and leaves the others alone', () => {
    const { terms } = addTerm([], { term: 'spacing', definition: 'old', documentId: 'doc-1' }, NOW)
    const id = terms[0]!.id
    const edited = editTerm(
      terms,
      id,
      { definition: 'new', tags: [' memory ', 'memory'] },
      '2026-12-03T00:00:00Z',
    )
    expect(edited[0]!.definition).toBe('new')
    expect(edited[0]!.tags).toEqual(['memory'])
    expect(edited[0]!.updatedAt).toBe('2026-12-03T00:00:00Z')
    expect(edited[0]!.createdAt).toBe(NOW)
  })

  it('deleting a term drops the links that pointed at it', () => {
    const a = addTerm([], { term: 'spacing', documentId: 'doc-1' }, NOW)
    const b = addTerm(a.terms, { term: 'interleaving', documentId: 'doc-1' }, NOW)
    const linked = linkTerms(b.terms, b.term.id, a.term.id).terms
    const after = deleteTerm(linked, a.term.id)
    expect(after).toHaveLength(1)
    expect(after[0]!.links).toEqual([])
  })

  it('filters by document and by course', () => {
    const terms = [
      makeTerm({ term: 'a', documentId: 'doc-1', courseId: 'c1' }, NOW),
      makeTerm({ term: 'b', documentId: 'doc-2', courseId: 'c1' }, NOW),
      makeTerm({ term: 'c', documentId: 'doc-3', courseId: 'c2' }, NOW),
    ]
    expect(termsForDocument(terms, 'doc-2')).toHaveLength(1)
    expect(termsForCourse(terms, 'c1')).toHaveLength(2)
  })

  it('sorts Arabic variants beside their own spelling', () => {
    const terms = [
      makeTerm({ term: 'ب', documentId: 'd' }, NOW),
      makeTerm({ term: 'أ', documentId: 'd' }, NOW),
      makeTerm({ term: 'ت', documentId: 'd' }, NOW),
    ]
    const sorted = sortedTerms(terms).map((t) => t.term)
    expect(sorted).toEqual(['أ', 'ب', 'ت'])
  })
})

describe('TXM-006 term links', () => {
  const pair = () => {
    const a = addTerm([], { term: 'spacing', documentId: 'd' }, NOW)
    const b = addTerm(a.terms, { term: 'interleaving', documentId: 'd' }, NOW)
    return { terms: b.terms, a: a.term.id, b: b.term.id }
  }

  it('links two ways', () => {
    const { terms, a, b } = pair()
    const linked = linkTerms(terms, a, b)
    expect(linked.ok).toBe(true)
    expect(linked.terms.find((t) => t.id === a)!.links).toEqual([b])
    expect(linked.terms.find((t) => t.id === b)!.links).toEqual([a])
  })

  it('refuses a link to itself', () => {
    const { terms, a } = pair()
    expect(linkTerms(terms, a, a)).toMatchObject({ ok: false, reason: 'self' })
  })

  it('refuses a link to a term that is not there', () => {
    const { terms, a } = pair()
    expect(linkTerms(terms, a, 'txm_missing')).toMatchObject({ ok: false, reason: 'missing' })
  })

  it('unlinks both ways', () => {
    const { terms, a, b } = pair()
    const linked = linkTerms(terms, a, b).terms
    const unlinked = unlinkTerms(linked, a, b)
    expect(unlinked.every((t) => t.links.length === 0)).toBe(true)
  })

  it('reports a link whose target is gone as broken', () => {
    const { terms, a } = pair()
    const orphaned = terms.map((t) => (t.id === a ? { ...t, links: ['txm_gone'] } : t))
    expect(brokenLinks(orphaned)).toEqual([{ termId: a, missing: 'txm_gone' }])
  })
})
