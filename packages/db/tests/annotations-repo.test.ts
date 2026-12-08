import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  MAX_BULK_IDS,
  bulkTriageAnnotations,
  createHighlightCandidates,
  createCardsFromHighlights,
  createSource,
  findOrCreateDeck,
  initDb,
  listAnnotations,
  setDb,
  triageHighlight,
  undoBulkTriage,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-annot-')), 'a.db') })
  setDb(db)
})

it('lists highlights with their source and bulk keeps, discards and undoes exactly', () => {
  const a = createSource({ title: 'Book A', content: 'x', url: 'https://example.com/a' }, { db })
  const b = createSource({ title: 'كتاب', content: 'y' }, { db })
  const ha = createHighlightCandidates(a.id, ['one', 'two', 'three'], { db })
  const hb = createHighlightCandidates(b.id, ['اقتباس'], { db })
  triageHighlight(ha[2]!.id, 'keep', { db })

  const rows = listAnnotations({ db })
  expect(rows).toHaveLength(4)
  const first = rows.find((r) => r.id === ha[0]!.id)!
  expect(first).toMatchObject({
    sourceTitle: 'Book A',
    sourceUrl: 'https://example.com/a',
    text: 'one',
    triaged: 0,
    cardId: null,
  })
  expect(rows.find((r) => r.id === hb[0]!.id)!.sourceTitle).toBe('كتاب')

  const ids = [ha[0]!.id, ha[1]!.id, ha[2]!.id, 99999]
  const result = bulkTriageAnnotations(ids, 'discard', { db })
  expect(result.missing).toEqual([99999])
  expect(result.changed.map((c) => c.id).sort()).toEqual([ha[0]!.id, ha[1]!.id, ha[2]!.id].sort())
  expect(result.changed.find((c) => c.id === ha[2]!.id)!.previous).toBe(1)
  expect(listAnnotations({ db }).filter((r) => r.triaged === 2)).toHaveLength(3)

  // A second identical bulk changes nothing, so there is nothing to undo twice.
  expect(bulkTriageAnnotations(ids, 'discard', { db }).changed).toEqual([])

  // One highlight is kept again by hand; undo must not overwrite that newer choice.
  triageHighlight(ha[1]!.id, 'keep', { db })
  expect(undoBulkTriage(result.changed, 'discard', { db })).toBe(2)
  const after = new Map(listAnnotations({ db }).map((r) => [r.id, r.triaged]))
  expect(after.get(ha[0]!.id)).toBe(0)
  expect(after.get(ha[1]!.id)).toBe(1)
  expect(after.get(ha[2]!.id)).toBe(1)
})

it('refuses a bulk request over the ceiling and ignores an empty one', () => {
  expect(bulkTriageAnnotations([], 'keep', { db })).toEqual({ changed: [], missing: [] })
  const many = Array.from({ length: MAX_BULK_IDS + 1 }, (_, i) => i + 1)
  expect(() => bulkTriageAnnotations(many, 'keep', { db })).toThrow(RangeError)
})

it('creates linked cards from highlight drafts once and skips the rest', () => {
  const src = createSource({ title: 'Cards src', content: 'x' }, { db })
  const hs = createHighlightCandidates(src.id, ['alpha fact', 'beta fact'], { db })
  const deck = findOrCreateDeck({ workspaceId: null }, 'Highlights deck', { db })
  expect(
    createCardsFromHighlights(deck.id + 999, [{ highlightId: hs[0]!.id, front: 'Q' }], {
      db,
      sourceWorkspaceId: src.workspaceId,
    }),
  ).toBeNull()
  const r = createCardsFromHighlights(
    deck.id,
    [
      { highlightId: hs[0]!.id, front: 'What is alpha?' },
      { highlightId: hs[1]!.id, front: '   ' },
      { highlightId: 999999, front: 'ghost' },
    ],
    { db, sourceWorkspaceId: src.workspaceId },
  )!
  expect(r.created).toHaveLength(1)
  expect(r.skippedInvalid.sort()).toEqual([hs[1]!.id, 999999].sort())
  const row = listAnnotations({ db }).find((a) => a.id === hs[0]!.id)!
  expect(row.cardId).toBe(r.created[0]!.cardId)
  expect(row.triaged).toBe(1)
  const again = createCardsFromHighlights(deck.id, [{ highlightId: hs[0]!.id, front: 'Q2' }], {
    db,
    sourceWorkspaceId: src.workspaceId,
  })!
  expect(again.created).toHaveLength(0)
  expect(again.skippedLinked).toEqual([hs[0]!.id])
})
