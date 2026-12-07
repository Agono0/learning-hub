/**
 * The glossary's storage (spec 18.57, TXM-001 to TXM-008): a term is one row per workspace, a second
 * add of the same spelling returns the first one, an edit touches only its own term, deleting drops
 * the links that pointed at it, and the filters count what a reader would see.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { findOrCreateDeck } from '../src/repos/cards'
import { cards } from '../src/schema'
import {
  addWorkspaceTerm,
  createCardsFromTerms,
  deleteWorkspaceTerm,
  editWorkspaceTerm,
  findTerms,
  getTerm,
  linkWorkspaceTerms,
  listTerms,
  termCardSource,
  type TermCardInput,
} from '../src/repos/terms'

let db: LearningHubDB
const ws = 'ws-1'
const now = '2026-12-04T00:00:00.000Z'

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'terms-')), 'db.sqlite') })
  setDb(db)
})

describe('TXM-001 term list', () => {
  it('adds a term with its anchor and keeps the definition', () => {
    const { term, added } = addWorkspaceTerm(
      {
        workspaceId: ws,
        now,
        term: {
          term: 'Photosynthesis',
          definition: 'How a plant turns light into sugar.',
          documentId: 'doc-1',
          anchor: { start: 12, end: 26 },
          tags: ['biology'],
        },
      },
      db,
    )
    expect(added).toBe(true)
    expect(term.anchor).toEqual({ start: 12, end: 26 })
    expect(getTerm(ws, term.id, db)?.definition).toBe('How a plant turns light into sugar.')
  })

  it('adds the same spelling twice as one term and never overwrites the definition', () => {
    const first = addWorkspaceTerm(
      {
        workspaceId: ws,
        now,
        term: { term: 'Mitosis', definition: 'Cell division.', documentId: 'd' },
      },
      db,
    )
    const second = addWorkspaceTerm(
      {
        workspaceId: ws,
        now,
        term: { term: 'mitosis', definition: 'Something else.', documentId: 'd' },
      },
      db,
    )
    expect(second.added).toBe(false)
    expect(second.term.id).toBe(first.term.id)
    expect(second.term.definition).toBe('Cell division.')
    expect(listTerms(ws, db)).toHaveLength(1)
  })

  it('keeps the same spelling in two documents as two terms', () => {
    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'Osmosis', documentId: 'a' } }, db)
    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'Osmosis', documentId: 'b' } }, db)
    expect(listTerms(ws, db)).toHaveLength(2)
  })

  it('edits one term only and leaves its neighbour alone', () => {
    const a = addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Alpha', documentId: 'd' } },
      db,
    )
    const b = addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Beta', documentId: 'd' } },
      db,
    )
    editWorkspaceTerm(
      { workspaceId: ws, id: a.term.id, patch: { definition: 'The first letter.' }, now },
      db,
    )
    expect(getTerm(ws, a.term.id, db)?.definition).toBe('The first letter.')
    expect(getTerm(ws, b.term.id, db)?.definition).toBe('')
  })

  it('drops the links that pointed at a deleted term', () => {
    const a = addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Gamma', documentId: 'd' } },
      db,
    )
    const b = addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Delta', documentId: 'd' } },
      db,
    )
    linkWorkspaceTerms({ workspaceId: ws, aId: a.term.id, bId: b.term.id }, db)
    expect(getTerm(ws, a.term.id, db)?.links).toEqual([b.term.id])

    expect(deleteWorkspaceTerm({ workspaceId: ws, id: b.term.id }, db)).toBe(true)
    expect(getTerm(ws, a.term.id, db)?.links).toEqual([])
    expect(listTerms(ws, db)).toHaveLength(1)
  })

  it('filters by document and course, and counts what is left', () => {
    addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Enzyme', documentId: 'd1', courseId: 'c1' } },
      db,
    )
    addWorkspaceTerm(
      { workspaceId: ws, now, term: { term: 'Catalyst', documentId: 'd1', courseId: 'c2' } },
      db,
    )
    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'Solvent', documentId: 'd2' } }, db)

    const byCourse = findTerms(ws, { courseId: 'c1' }, db)
    expect(byCourse.items.map((term) => term.term)).toEqual(['Enzyme'])
    expect(byCourse.counts.byCourse).toEqual({ c1: 1 })

    const byDocument = findTerms(ws, { documentId: 'd1' }, db)
    expect(byDocument.items).toHaveLength(2)
    expect(byDocument.counts.byDocument).toEqual({ d1: 2 })
  })

  it('folds two spellings of one Arabic term into one, and keeps the list sorted by that fold', () => {
    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'إعراب', documentId: 'd' } }, db)
    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'اعراب', documentId: 'd' } }, db)
    expect(listTerms(ws, db)).toHaveLength(1)

    addWorkspaceTerm({ workspaceId: ws, now, term: { term: 'بلاغة', documentId: 'd' } }, db)
    const sorted = findTerms(ws, { documentId: 'd' }, db).items.map((term) => term.term)
    expect(sorted).toHaveLength(2)
    expect(sorted[0]).toBe('إعراب')
  })
})

describe('TXM-005 a term becomes a review card', () => {
  const pair = (termId: string, front: string, back: string): TermCardInput => ({
    termId,
    front,
    back,
  })

  it('writes one card into the deck and tags it with the term id', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Glossary', { emoji: '\u{1F4D6}', db })
    const outcome = createCardsFromTerms(
      deck.id,
      [pair('txm_a', 'Mitochondrion', 'The organelle that makes ATP.')],
      { db },
    )
    expect(outcome?.created).toEqual([{ termId: 'txm_a', cardId: expect.any(Number) }])
    const rows = db.select().from(cards).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.source).toBe(termCardSource('txm_a'))
    expect(rows[0]!.content).toEqual({
      basic: { front: 'Mitochondrion', back: 'The organelle that makes ATP.' },
    })
  })

  it('adds nothing twice when the same term is pressed again', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Glossary', { db })
    createCardsFromTerms(deck.id, [pair('txm_a', 'Mitochondrion', 'ATP.')], { db })
    const second = createCardsFromTerms(deck.id, [pair('txm_a', 'Mitochondrion', 'ATP.')], { db })
    expect(second?.created).toEqual([])
    expect(second?.skippedExisting).toEqual(['txm_a'])
    expect(db.select().from(cards).all()).toHaveLength(1)
  })

  it('refuses a term with an empty back and writes no card for it', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Glossary', { db })
    const outcome = createCardsFromTerms(
      deck.id,
      [pair('txm_empty', 'Entropy', '   '), pair('txm_ok', 'Entropy', 'Disorder.')],
      { db },
    )
    expect(outcome?.skippedInvalid).toEqual(['txm_empty'])
    expect(outcome?.created).toHaveLength(1)
    expect(db.select().from(cards).all()).toHaveLength(1)
  })

  it('returns null when the deck is gone, so the caller states a failure', () => {
    expect(createCardsFromTerms(999_999, [pair('txm_a', 'A', 'B')], { db })).toBeNull()
  })
})
