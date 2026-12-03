import { beforeEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq } from 'drizzle-orm'
import { applyAllPendingVersions, createChannel, subscribeToChannel } from '@learning-hub/core'
import type { FetchLike } from '../src/cloud-sync'
import * as schema from '../src/schema'
import { cards as cardsTable, revlog as revlogTable } from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  DbChannelSyncStore,
  listSyncRecords,
  refreshSubscriptionManifestView,
} from '../src/repos/share-channels'
import { importChannelDeck } from '../src/repos/share-channel-import'
import {
  clearSubscriptionEnd,
  endChannelSubscription,
  restoreRemovedCards,
  unsubscribeFacts,
} from '../src/repos/share-channel-unsubscribe'
import { syncSubscriptionOverHttp } from '../src/share-channel-sync'

function createInMemoryDb(): { raw: RawSqliteHandle; db: LearningHubDB } {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { raw, db }
}

const manifest = (channelId: string) =>
  createChannel({
    channelId,
    type: 'deck',
    title: 'Shared Physics Deck',
    authorHandle: 'heron',
    visibility: 'link',
    items: [
      { id: 'i1', content: { front: 'Q1?', back: 'A1' } },
      { id: 'i2', content: { front: 'Q2?', back: 'A2' } },
    ],
    now: '2026-01-01T00:00:00Z',
  })

/** A subscribed deck with its cards imported, plus one card the learner made themselves. */
function seedLearnerDeck(channelId: string) {
  const m = manifest(channelId)
  const store = new DbChannelSyncStore()
  const fresh = subscribeToChannel(channelId, '2026-01-01T01:00:00Z')
  const seeded = applyAllPendingVersions([], fresh, m)
  store.saveLocalItems(channelId, seeded.items)
  store.saveSubscription({ ...fresh, localVersion: seeded.result.newVersion })
  refreshSubscriptionManifestView({
    channelId,
    title: m.title,
    authorHandle: m.authorHandle,
    contentType: 'deck',
    visibility: 'link',
    seenVersion: m.currentVersion,
  })
  const imported = importChannelDeck(channelId)
  return { store, imported, manifest: m }
}

function reviewOneCard(db: LearningHubDB, cardId: number) {
  db.insert(revlogTable)
    .values({
      id: Date.now(),
      cardId,
      rating: 3,
      state: 2,
      elapsedDays: 1,
      scheduledDays: 4,
      timeMs: 1200,
      reviewedAt: '2026-01-02T00:00:00.000Z',
    })
    .run()
}

function channelCards(db: LearningHubDB, channelId: string) {
  return db
    .select()
    .from(cardsTable)
    .all()
    .filter((c) => (c.sourceKey ?? '').startsWith(`channel:${channelId}/`))
}

describe('10.70 unsubscribing with each outcome', () => {
  let db: LearningHubDB

  beforeEach(() => {
    ;({ db } = createInMemoryDb())
  })

  it('states the deck name, the card count and the review count before acting', () => {
    const { imported } = seedLearnerDeck('ch-phys')
    reviewOneCard(db, channelCards(db, 'ch-phys')[0]!.id)
    const facts = unsubscribeFacts('ch-phys', {}, db)
    expect(facts).toMatchObject({
      channelId: 'ch-phys',
      deckName: 'Shared Physics Deck',
      cardCount: 2,
      reviewCount: 1,
      endedAt: null,
      endOutcome: null,
    })
    expect(imported.ok).toBe(true)
  })

  it('keep: cards stay frozen, scheduling intact, the end is recorded, history untouched', () => {
    const { imported } = seedLearnerDeck('ch-phys')
    const [first] = channelCards(db, 'ch-phys')
    reviewOneCard(db, first!.id)
    const before = db.select().from(cardsTable).where(eq(cardsTable.id, first!.id)).all()[0]

    const result = endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'keep', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.removedCardIds).toEqual([])

    const after = db.select().from(cardsTable).where(eq(cardsTable.id, first!.id)).all()[0]
    // Content, tags and scheduling state survive: only the link to the channel is gone from view.
    expect(after).toEqual(before)
    expect(channelCards(db, 'ch-phys')).toHaveLength(2)
    expect(db.select().from(revlogTable).all()).toHaveLength(1)

    const row = unsubscribeFacts('ch-phys', {}, db)
    expect(row).toMatchObject({ endedAt: '2026-05-01T10:00:00.000Z', endOutcome: 'keep' })
    expect(imported.ok).toBe(true)
  })

  it('remove: only the channel cards go, the learner own card stays, history survives', () => {
    const { imported } = seedLearnerDeck('ch-phys')
    const channel = channelCards(db, 'ch-phys')
    reviewOneCard(db, channel[0]!.id)
    // The learner extends the imported deck with a card of their own.
    db.insert(cardsTable)
      .values({
        deckId: imported.deckId!,
        type: 'basic',
        content: { basic: { front: 'mine', back: 'mine' } },
        tags: [],
        due: '2026-01-02T00:00:00.000Z',
      })
      .run()
    const deckCardsBefore = db
      .select()
      .from(cardsTable)
      .where(eq(cardsTable.deckId, imported.deckId!))
      .all()
    expect(deckCardsBefore).toHaveLength(3)

    const result = endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'remove', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.removedCardIds.sort()).toEqual(channel.map((c) => c.id).sort())
    expect(result.keptReviewRows).toBe(1)

    const left = db.select().from(cardsTable).where(eq(cardsTable.deckId, imported.deckId!)).all()
    expect(left).toHaveLength(1)
    expect(left[0]!.sourceKey).toBeNull() // the card the learner made
    // USB-001 rule 2: the review rows outlive the cards they describe.
    expect(db.select().from(revlogTable).all()).toHaveLength(1)
  })

  it('undo puts the removed cards back with their scheduling state, and the subscription stays ended', () => {
    const { imported } = seedLearnerDeck('ch-phys')
    const before = channelCards(db, 'ch-phys').sort((a, b) => a.id - b.id)
    endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'remove', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    expect(channelCards(db, 'ch-phys')).toHaveLength(0)

    const undo = restoreRemovedCards('ch-phys', { now: '2026-05-01T10:00:10.000Z' }, db)
    expect(undo).toEqual({ ok: true, restored: 2 })
    const after = channelCards(db, 'ch-phys').sort((a, b) => a.id - b.id)
    expect(after.map((c) => c.id)).toEqual(before.map((c) => c.id))
    expect(after.map((c) => c.due)).toEqual(before.map((c) => c.due))
    expect(after.map((c) => c.stability)).toEqual(before.map((c) => c.stability))

    const facts = unsubscribeFacts('ch-phys', {}, db)
    expect(facts?.endedAt).toBe('2026-05-01T10:00:00.000Z')
    expect(facts?.endOutcome).toBe('keep')
    expect(imported.ok).toBe(true)
  })

  it('refuses an undo after the window and forgets the snapshot', () => {
    seedLearnerDeck('ch-phys')
    endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'remove', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    const late = restoreRemovedCards('ch-phys', { now: '2026-05-01T10:01:00.000Z' }, db)
    expect(late).toEqual({ ok: false, error: 'the undo window has closed' })
    expect(channelCards(db, 'ch-phys')).toHaveLength(0)
    expect(unsubscribeFacts('ch-phys', {}, db)?.undoOpen).toBe(false)
  })
})

describe('10.70 fetching truly stops', () => {
  let db: LearningHubDB

  beforeEach(() => {
    ;({ db } = createInMemoryDb())
  })

  it('records ended and makes no network call for an ended subscription', async () => {
    const { store } = seedLearnerDeck('ch-phys')
    endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'keep', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    let calls = 0
    const fetchFn = (async () => {
      calls += 1
      throw new Error('the network must not be touched for an ended subscription')
    }) as unknown as FetchLike

    const record = await syncSubscriptionOverHttp(store, 'ch-phys', 'https://host.example', fetchFn)
    expect(record.outcome).toBe('ended')
    expect(calls).toBe(0)
    // The stop is recorded too, so the learner can see when it stopped rather than an empty log.
    expect(listSyncRecords('ch-phys', { limit: 5 }).map((r) => r.outcome)).toContain('ended')
  })

  it('still fetches for a subscription that is only closed, not ended', async () => {
    const { store } = seedLearnerDeck('ch-phys')
    let calls = 0
    const fetchFn = (async () => {
      calls += 1
      throw new Error('host unreachable in this test')
    }) as unknown as FetchLike
    await syncSubscriptionOverHttp(store, 'ch-phys', 'https://host.example', fetchFn)
    // The instrument is live: without an end, the fetch path does try the network.
    expect(calls).toBeGreaterThan(0)
  })
})

describe('10.70 following again is a fresh start that re-links kept cards', () => {
  let db: LearningHubDB

  beforeEach(() => {
    ;({ db } = createInMemoryDb())
  })

  it('clears the recorded end and re-imports without duplicating kept cards', () => {
    const { imported, manifest: m } = seedLearnerDeck('ch-phys')
    const keptIds = channelCards(db, 'ch-phys')
      .map((c) => c.id)
      .sort()
    endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'keep', at: '2026-05-01T10:00:00.000Z' },
      db,
    )

    // Following the same link again: the ended row is reused, then the deck is imported again.
    expect(clearSubscriptionEnd('ch-phys', db)).toBe(true)
    expect(unsubscribeFacts('ch-phys', {}, db)?.endedAt).toBeNull()
    const again = importChannelDeck('ch-phys')
    expect(again.ok).toBe(true)
    expect(again.created).toBe(0) // matched by sourceKey, not duplicated
    expect(
      channelCards(db, 'ch-phys')
        .map((c) => c.id)
        .sort(),
    ).toEqual(keptIds)
    expect(again.deckId).toBe(imported.deckId)
    expect(m.title).toBe('Shared Physics Deck')
  })

  it('imports cards the learner removed as new cards, plainly', () => {
    const { imported } = seedLearnerDeck('ch-phys')
    endChannelSubscription(
      { channelId: 'ch-phys', outcome: 'remove', at: '2026-05-01T10:00:00.000Z' },
      db,
    )
    clearSubscriptionEnd('ch-phys', db)
    const again = importChannelDeck('ch-phys')
    expect(again.ok).toBe(true)
    expect(again.created).toBe(2) // removal was their choice; its consequence is a clean slate
    expect(again.deckId).toBe(imported.deckId)
  })
})
