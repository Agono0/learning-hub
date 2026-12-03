import { describe, expect, it } from 'vitest'
import {
  TERM_CSV_HEADER,
  cardsFromTerms,
  csvToTerms,
  makeTerm,
  mergeCourseGlossary,
  termToCard,
  termsToCsv,
} from '../src/terms'

const NOW = '2026-12-02T00:00:00Z'

describe('TXM-004 course glossary', () => {
  it('merges one term from two documents and keeps both sources', () => {
    const terms = [
      makeTerm({ term: 'spacing', definition: 'Same.', documentId: 'doc-1', courseId: 'c1' }, NOW),
      makeTerm({ term: 'Spacing', definition: 'Same.', documentId: 'doc-2', courseId: 'c1' }, NOW),
    ]
    const glossary = mergeCourseGlossary(terms)
    expect(glossary.entries).toHaveLength(1)
    expect(glossary.entries[0]!.sources.sort()).toEqual(['doc-1', 'doc-2'])
    expect(glossary.entries[0]!.conflict).toBe(false)
  })

  it('lists two different definitions as a conflict rather than picking one', () => {
    const terms = [
      makeTerm({ term: 'spacing', definition: 'Gaps between sessions.', documentId: 'doc-1' }, NOW),
      makeTerm({ term: 'spacing', definition: 'Space between letters.', documentId: 'doc-2' }, NOW),
    ]
    const glossary = mergeCourseGlossary(terms)
    expect(glossary.conflicts).toHaveLength(1)
    expect(glossary.conflicts[0]!.definitions).toHaveLength(2)
  })

  it('does not call an empty definition a conflict', () => {
    const terms = [
      makeTerm({ term: 'spacing', definition: 'Real.', documentId: 'doc-1' }, NOW),
      makeTerm({ term: 'spacing', definition: '', documentId: 'doc-2' }, NOW),
    ]
    expect(mergeCourseGlossary(terms).conflicts).toHaveLength(0)
  })

  it('sorts entries by the folded key', () => {
    const terms = [
      makeTerm({ term: 'interleaving', documentId: 'd' }, NOW),
      makeTerm({ term: 'elaboration', documentId: 'd' }, NOW),
    ]
    expect(mergeCourseGlossary(terms).entries.map((e) => e.term)).toEqual([
      'elaboration',
      'interleaving',
    ])
  })
})

describe('TXM-005 term cards', () => {
  it('makes a card with the term on the front and the definition on the back', () => {
    const term = makeTerm(
      { term: 'spacing', definition: 'Gaps between sessions.', tags: ['memory'] },
      NOW,
    )
    expect(termToCard(term)).toEqual({
      termId: term.id,
      front: 'spacing',
      back: 'Gaps between sessions.',
      tags: ['memory'],
    })
  })

  it('refuses a card for a term with no definition, and names it as skipped', () => {
    const withDefinition = makeTerm({ term: 'spacing', definition: 'Real.' }, NOW)
    const without = makeTerm({ term: 'interleaving', definition: '  ' }, NOW)
    const result = cardsFromTerms([withDefinition, without])
    expect(result.cards).toHaveLength(1)
    expect(result.skipped).toEqual([without.id])
  })
})

describe('TXM-007 term CSV', () => {
  const sample = () => [
    makeTerm(
      {
        term: 'retrieval practice',
        definition: 'Pulling an answer out, not rereading.',
        tags: ['memory', 'exam'],
        courseId: 'c1',
        documentId: 'doc-1',
      },
      NOW,
    ),
    makeTerm(
      { term: 'spacing, again', definition: 'Has a comma, and a "quote".', documentId: 'doc-1' },
      NOW,
    ),
  ]

  it('round trips every field, including commas and quotes', () => {
    const csv = termsToCsv(sample())
    expect(csv.split('\n')[0]).toBe(TERM_CSV_HEADER.join(','))
    const back = csvToTerms(csv, NOW)
    expect(back.errors).toEqual([])
    expect(
      back.terms.map((t) => [t.term, t.definition, t.tags.join(' '), t.courseId, t.documentId]),
    ).toEqual([
      ['retrieval practice', 'Pulling an answer out, not rereading.', 'memory exam', 'c1', 'doc-1'],
      ['spacing, again', 'Has a comma, and a "quote".', '', null, 'doc-1'],
    ])
  })

  it('imports a file saved by a spreadsheet with a byte order mark', () => {
    const csv = '\uFEFFterm,definition\nspacing,Gaps.\n'
    const back = csvToTerms(csv, NOW)
    expect(back.terms).toHaveLength(1)
    expect(back.terms[0]!.term).toBe('spacing')
  })

  it('imports a file with no header row', () => {
    const back = csvToTerms('spacing,Gaps.\n', NOW)
    expect(back.terms[0]!.term).toBe('spacing')
  })

  it('reports a row with no term with its row number', () => {
    const back = csvToTerms('term,definition\nspacing,Gaps.\n,no term here\n', NOW)
    expect(back.terms).toHaveLength(1)
    expect(back.errors).toEqual([{ row: 3, reason: 'missing term' }])
  })

  it('keeps Arabic terms through the round trip', () => {
    const terms = [
      makeTerm({ term: 'التباعد', definition: 'فواصل بين الجلسات.', documentId: 'doc-1' }, NOW),
    ]
    const back = csvToTerms(termsToCsv(terms), NOW)
    expect(back.terms[0]!.term).toBe('التباعد')
    expect(back.terms[0]!.definition).toBe('فواصل بين الجلسات.')
  })
})
