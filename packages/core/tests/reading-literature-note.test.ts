import { LEGACY_EN as copyCatalog1 } from '../src/i18n/catalogs/legacy-en'
import { describe, expect, it } from 'vitest'
import {
  BROKEN_SOURCE_KEY,
  CITATION_CHANGED_KEY,
  LITERATURE_KIND,
  LITERATURE_SUPERTAG,
  QUOTES_HEADING,
  backlinkLabel,
  citationChange,
  insertQuotes,
  literatureCitation,
  literatureNoteFields,
  literatureNoteTemplate,
  literatureNoteTitle,
  quoteBlock,
  quotesFromHighlights,
  sourceLinkState,
} from '@learning-hub/core/reading/literature-note'
import {
  NOTE_REVIEW_SOURCE,
  cardLinksNote,
  firstQuote,
  noteCardDraft,
  noteDeletePrompt,
  quotesForReview,
} from '@learning-hub/core/reading/note-review'

const source = {
  id: 12,
  title: 'On Reading',
  url: 'https://example.com/on-reading',
  kind: 'pdf',
  author: 'A. Reader',
  year: '2020',
}

describe('the literature note template (RWF-006 rule 1)', () => {
  const draft = literatureNoteTemplate({
    source,
    citedAt: new Date('2026-12-05T09:00:00.000Z'),
  })

  it('has a summary heading and a link back to the source', () => {
    expect(draft.content).toContain('## Summary')
    expect(draft.content).toContain('[[On Reading]]')
    expect(draft.content).toContain('https://example.com/on-reading')
  })

  it('records the citation as it was at the time of writing', () => {
    expect(draft.fields.citation).toBe(literatureCitation(source, 'plain'))
    expect(draft.fields.citedAt).toBe('2026-12-05T09:00:00.000Z')
    expect(draft.fields.sourceId).toBe('12')
  })

  it('titles the note after the source without a second note clashing', () => {
    expect(literatureNoteTitle(source)).toBe('Literature note — On Reading')
    expect(literatureNoteTitle({ title: '  ' })).toBe('Literature note')
  })

  it('marks the note as a literature note for the notes list', () => {
    const fields = literatureNoteFields(draft)
    expect(fields.kind).toBe(LITERATURE_KIND)
    expect(LITERATURE_SUPERTAG).toBe('literature')
  })

  it('warns about a citation with a missing author or year instead of inventing one', () => {
    const bare = literatureNoteTemplate({ source: { id: 1, title: 'T' } })
    expect(bare.warnings).toContain('missing-author')
    expect(bare.warnings).toContain('missing-year')
    expect(bare.fields.citation).toBe('T.')
    expect(draft.warnings).toEqual([])
  })
})

describe('quotes (RWF-006 rule 2)', () => {
  it('writes a quote as a blockquote with a backlink and a page', () => {
    const block = quoteBlock(
      { highlightId: 1, text: 'A sentence worth keeping.', pageLabel: 'p. 12' },
      'On Reading',
    )
    expect(block).toContain('> A sentence worth keeping.')
    expect(block).toContain('[[On Reading]]')
    expect(block).toContain('p. 12')
  })

  it('keeps the person note under the quote', () => {
    const block = quoteBlock(
      { highlightId: 1, text: 'Q', note: 'my thought' },
      copyCatalog1['habits.insights.markSkipped'],
    )
    expect(block).toContain('my thought')
  })

  it('writes nothing for an empty quote', () => {
    expect(
      quoteBlock({ highlightId: 1, text: '   ' }, copyCatalog1['habits.insights.markSkipped']),
    ).toBe('')
  })

  it('inserts quotes under the heading and keeps the rest of the note', () => {
    const draft = literatureNoteTemplate({ source })
    const result = insertQuotes(
      draft.content,
      [
        { highlightId: 1, text: 'First kept line.' },
        { highlightId: 2, text: 'Second kept line.' },
      ],
      'On Reading',
    )
    expect(result.inserted).toBe(2)
    expect(result.content).toContain('First kept line.')
    expect(result.content.indexOf('First kept line.')).toBeGreaterThan(
      result.content.indexOf(QUOTES_HEADING),
    )
    expect(result.content).toContain('## My thoughts')
  })

  it('adds the heading when the note has none', () => {
    const result = insertQuotes(
      '## Summary\n\ntext\n',
      [{ highlightId: 1, text: 'Q' }],
      copyCatalog1['habits.insights.markSkipped'],
    )
    expect(result.content).toContain(QUOTES_HEADING)
    expect(result.content).toContain('> Q')
  })

  it('counts an empty highlight as skipped, not inserted', () => {
    const result = insertQuotes(
      '## Key quotes\n\n',
      [{ highlightId: 1, text: '  ' }],
      copyCatalog1['habits.insights.markSkipped'],
    )
    expect(result.inserted).toBe(0)
    expect(result.skipped).toBe(1)
  })

  it('dedupes and caps the quotes it takes from highlights', () => {
    const quotes = quotesFromHighlights(
      [
        { highlightId: 1, text: 'a' },
        { highlightId: 1, text: 'a' },
        { highlightId: 2, text: 'b' },
      ],
      { max: 2 },
    )
    expect(quotes.map((quote) => quote.highlightId)).toEqual([1, 2])
  })
})

describe('a citation that moved (RWF-006 rule 3)', () => {
  const draft = literatureNoteTemplate({ source })

  it('reports no change while the source metadata is the same', () => {
    expect(citationChange(draft.fields, source).changed).toBe(false)
  })

  it('reports the change and keeps the stored line', () => {
    const change = citationChange(draft.fields, { ...source, year: '2021' })
    expect(change.changed).toBe(true)
    expect(change.stored).toBe(draft.fields.citation)
    expect(change.current).toContain('2021')
  })

  it('names the message key the note shows', () => {
    expect(CITATION_CHANGED_KEY).toBe('l18.inbox.note.citationChanged')
  })
})

describe('a deleted source (RWF-006 rule 4)', () => {
  it('marks the link broken and keeps the note', () => {
    expect(sourceLinkState({ sourceId: '12' }, true)).toBe('linked')
    expect(sourceLinkState({ sourceId: '12' }, false)).toBe('broken')
    expect(BROKEN_SOURCE_KEY).toBe('l18.inbox.note.brokenSource')
  })
})

describe('a note becomes one card (RWF-012)', () => {
  const note = {
    id: 40,
    title: 'On Reading',
    bullets: [
      { id: 1, content: '' },
      { id: 2, content: '> The first kept quote.' },
      { id: 3, content: 'Another quote.' },
    ],
    sourceId: 12,
  }

  it('asks with the heading and answers with the first kept quote', () => {
    const result = noteCardDraft(note)
    expect(result.draft).toMatchObject({
      front: 'On Reading',
      back: 'The first kept quote.',
      noteId: 40,
      bulletId: 2,
      sourceId: 12,
      source: NOTE_REVIEW_SOURCE,
    })
  })

  it('refuses a note with no heading or no quote', () => {
    expect(noteCardDraft({ ...note, title: ' ' }).refusal).toBe('no-title')
    expect(noteCardDraft({ ...note, bullets: [{ id: 1, content: ' ' }] }).refusal).toBe('no-quote')
  })

  it('links the card to the note', () => {
    expect(cardLinksNote({ noteId: 40 })).toBe(true)
    expect(cardLinksNote({ noteId: null })).toBe(false)
  })

  it('asks about the card before deleting the note', () => {
    const prompt = noteDeletePrompt(9)
    expect(prompt?.cardId).toBe(9)
    expect(prompt?.choices).toContain('keep-card')
    expect(noteDeletePrompt(null)).toBeNull()
  })

  it('strips the bullet marker from the answer', () => {
    expect(firstQuote({ bullets: [{ id: 1, content: '- A bullet line' }] })?.text).toBe(
      'A bullet line',
    )
  })

  it('drops empty quotes from the review list', () => {
    expect(
      quotesForReview([
        { highlightId: 1, text: ' ' },
        { highlightId: 2, text: 'kept' },
      ]).map((quote) => quote.highlightId),
    ).toEqual([2])
  })

  it('keeps the backlink label free of brackets that would end the link early', () => {
    expect(backlinkLabel('A [bracket] title')).toBe('[[A bracket title]]')
  })
})
