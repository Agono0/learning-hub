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
import {
  addWorkspaceTerm,
  deleteWorkspaceTerm,
  editWorkspaceTerm,
  findTerms,
  getTerm,
  linkWorkspaceTerms,
  listTerms,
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
