import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, type LearningHubDB } from '../src/index'
import { cards } from '../src/schema'
import { findOrCreateDeck } from '../src/repos/cards'
import {
  applyCardBulk,
  browserRowsByIds,
  readBrowserCandidates,
  undoCardBulk,
} from '../src/repos/card-browser'

let db: LearningHubDB
let deck: number
let other: number

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'card-browser-')), 'db.sqlite') })
  deck = findOrCreateDeck({ workspaceId: null }, 'Biology', { db }).id
  other = findOrCreateDeck({ workspaceId: null }, 'Chemistry', { db }).id
})

function makeCard(extra: { suspended?: boolean; tags?: string[]; buried?: boolean } = {}): number {
  const [row] = db
    .insert(cards)
    .values({
      deckId: deck,
      type: 'basic',
      content: { basic: { front: 'front', back: 'back' } },
      tags: extra.tags ?? [],
      suspended: extra.suspended ?? false,
      buryUntil: extra.buried ? new Date('2026-12-20T00:00:00.000Z').toISOString() : null,
      due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
    })
    .returning()
    .all()
  return row!.id
}

const INSTALL = { workspaceId: null } as const

const read = (id: number) => browserRowsByIds([id], INSTALL, db)[0]!

it('reads a deck filter and reports whether the ceiling was reached', () => {
  makeCard()
  const { rows, truncated } = readBrowserCandidates(
    { deckId: deck, tags: [], state: null, suspended: null, sort: 'created', dir: 'desc' },
    INSTALL,
    db,
  )
  expect(rows.length).toBeGreaterThan(0)
  expect(rows.every((row) => row.deckId === deck)).toBe(true)
  expect(truncated).toBe(false)
})

it('suspends only the cards that were not suspended, and writes nothing to the ones it left alone', () => {
  const a = makeCard({ tags: ['kept'], buried: true })
  const b = makeCard({ suspended: true, tags: ['untouched'] })
  const before = read(b)
  const result = applyCardBulk([a, b], { action: 'suspend' }, { db })
  expect(result.plan.changed.map((change) => change.id)).toEqual([a])
  expect(result.plan.unchanged).toEqual([b])
  expect(read(a).suspended).toBe(true)
  // The already-suspended card is byte-for-byte what it was: the unchanged path really writes nothing.
  expect(read(b)).toEqual(before)
  // And it is not in the undo record, so an undo cannot "restore" a row the action never touched.
  expect(result.undo?.cards.map((change) => change.id)).toEqual([a])
})

it('puts the before state back on undo', () => {
  const a = makeCard()
  const applied = applyCardBulk([a], { action: 'suspend' }, { db })
  expect(read(a).suspended).toBe(true)
  const undone = undoCardBulk(applied.undo!, { db })
  expect(undone.restored).toBe(1)
  expect(read(a).suspended).toBe(false)
})

it('refuses the whole undo once an affected card has been reviewed since', () => {
  const a = makeCard()
  const applied = applyCardBulk([a], { action: 'suspend' }, { db })
  db.update(cards)
    .set({ lastReview: new Date(Date.now() + 60_000).toISOString() })
    .where(eq(cards.id, a))
    .run()
  const undone = undoCardBulk(applied.undo!, { db })
  expect(undone.refused).toBe('reviewed-since')
  expect(undone.reviewedSince).toEqual([a])
  expect(undone.restored).toBe(0)
  expect(read(a).suspended).toBe(true)
})

it('moves a selection to another deck and restores the original deck on undo', () => {
  const a = makeCard()
  const b = makeCard()
  const applied = applyCardBulk([a, b], { action: 'move-deck', deckId: other }, { db })
  expect(applied.plan.changed).toHaveLength(2)
  expect(read(a).deckId).toBe(other)
  const undone = undoCardBulk(applied.undo!, { db })
  expect(undone.restored).toBe(2)
  expect(read(a).deckId).toBe(deck)
})

it('adds a tag and then removes it, and the undo puts the tag list back', () => {
  const a = makeCard({ tags: ['keep'] })
  const added = applyCardBulk([a], { action: 'add-tags', tags: ['new-one'] }, { db })
  expect(added.plan.changed).toHaveLength(1)
  expect(read(a).tags).toEqual(['keep', 'new-one'])
  const removed = applyCardBulk([a], { action: 'remove-tags', tags: ['keep'] }, { db })
  expect(read(a).tags).toEqual(['new-one'])
  const undone = undoCardBulk(removed.undo!, { db })
  expect(undone.restored).toBe(1)
  expect(read(a).tags).toEqual(['keep', 'new-one'])
})

it('adds a tag once, even when the card already carries it in another case', () => {
  const a = makeCard({ tags: ['biology'] })
  const applied = applyCardBulk([a], { action: 'add-tags', tags: ['Biology'] }, { db })
  expect(applied.plan.changed).toEqual([])
  expect(applied.plan.unchanged).toEqual([a])
  expect(read(a).tags).toEqual(['biology'])
})

it('reads and writes nothing outside the workspace it is scoped to (#6433)', () => {
  const THEIRS = 'ws-somebody-else'
  const theirDeck = findOrCreateDeck({ workspaceId: THEIRS }, 'Theirs', { db }).id
  const [theirs] = db
    .insert(cards)
    .values({
      deckId: theirDeck,
      workspaceId: THEIRS,
      type: 'basic',
      content: { basic: { front: 'theirs', back: 'theirs' } },
      tags: [],
      suspended: false,
      due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
    })
    .returning()
    .all()
  const id = theirs!.id

  // The read under the install's scope does not see it, and neither does the write: the id is not
  // found rather than changed, which is what the route reports as missing.
  expect(browserRowsByIds([id], INSTALL, db)).toEqual([])
  expect(browserRowsByIds([id], { workspaceId: THEIRS }, db)).toHaveLength(1)
  const applied = applyCardBulk([id], { action: 'suspend' }, { db })
  expect(applied.plan.changed).toHaveLength(0)
  expect(applied.plan.missing).toEqual([id])
  const still = db.select().from(cards).where(eq(cards.id, id)).all()[0]!
  expect(still.suspended).toBe(false)
})

it('deletes the cards and refuses to undo a delete', () => {
  const a = makeCard()
  const applied = applyCardBulk([a], { action: 'delete' }, { db })
  expect(applied.plan.changed).toHaveLength(1)
  expect(applied.undo).toBeNull()
  expect(browserRowsByIds([a], INSTALL, db)).toEqual([])
  const undone = undoCardBulk(
    {
      action: 'delete',
      at: new Date().toISOString(),
      cards: [
        {
          id: a,
          before: { deckId: deck, tags: [], suspended: false, buryUntil: null },
          after: { deckId: deck, tags: [], suspended: false, buryUntil: null },
        },
      ],
    },
    { db },
  )
  expect(undone.refused).toBe('not-undoable')
})

it('reports ids it was asked about but could not find instead of failing the batch', () => {
  const a = makeCard()
  const result = applyCardBulk([a, 999_999], { action: 'suspend' }, { db })
  expect(result.plan.changed.map((change) => change.id)).toEqual([a])
  expect(result.plan.missing).toEqual([999_999])
})
