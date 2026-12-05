/**
 * Host-side reach (spec 10.109 WDN-002): distinct opaque ids, a first and last
 * sight, and nothing that could name a subscriber.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { describe, expect, it } from 'vitest'
import { closeChannel, createChannel } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  countHostSubscribers,
  ensureSubscriberId,
  forgetHostSubscriber,
  hostedChannelAudience,
  recordHostSubscriber,
} from '../src/repos'
import { hostChannel, setHostedChannelManifest } from '../src/repos'
import { serveHostedChannelManifest } from '../src/share-channel-serve'

function freshDb(): { db: LearningHubDB; raw: RawSqliteHandle } {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { db, raw }
}

const ID_A = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const ID_B = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'

function hosted(db: LearningHubDB, channelId = 'ch-aud') {
  const manifest = createChannel({
    channelId,
    type: 'deck',
    title: 'Reach Deck',
    authorHandle: 'heron',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
    now: '2026-01-01T00:00:00Z',
  })
  expect(hostChannel(manifest, db).ok).toBe(true)
  return manifest
}

describe('counting reach', () => {
  it('counts distinct ids, not fetches', () => {
    const { db } = freshDb()
    hosted(db)
    recordHostSubscriber('ch-aud', ID_A, '2026-02-01T00:00:00Z', db)
    recordHostSubscriber('ch-aud', ID_A, '2026-02-02T00:00:00Z', db)
    recordHostSubscriber('ch-aud', ID_B, '2026-02-02T00:00:00Z', db)
    expect(countHostSubscribers('ch-aud', db)).toBe(2)
  })

  it('keeps the first sight and moves the last', () => {
    const { db, raw } = freshDb()
    hosted(db)
    recordHostSubscriber('ch-aud', ID_A, '2026-02-01T00:00:00Z', db)
    recordHostSubscriber('ch-aud', ID_A, '2026-03-01T00:00:00Z', db)
    const row = raw
      .prepare(
        'SELECT first_seen_at, last_seen_at FROM "share_channel_host_subscribers" WHERE channel_id = ?',
      )
      .get('ch-aud') as { first_seen_at: string; last_seen_at: string }
    expect(row.first_seen_at).toBe('2026-02-01T00:00:00Z')
    expect(row.last_seen_at).toBe('2026-03-01T00:00:00Z')
  })

  it('refuses an id that could name a person', () => {
    const { db } = freshDb()
    hosted(db)
    expect(recordHostSubscriber('ch-aud', 'someone@example.com', undefined, db).ok).toBe(false)
    expect(countHostSubscribers('ch-aud', db)).toBe(0)
  })

  it('reports the audience with the moment it was read', () => {
    const { db } = freshDb()
    hosted(db)
    recordHostSubscriber('ch-aud', ID_A, '2026-02-01T00:00:00Z', db)
    const audience = hostedChannelAudience('ch-aud', db, '2026-02-03T00:00:00Z')
    expect(audience).toEqual({ subscriberCount: 1, asOf: '2026-02-03T00:00:00Z' })
  })

  it('forgets one subscriber when they leave', () => {
    const { db } = freshDb()
    hosted(db)
    recordHostSubscriber('ch-aud', ID_A, undefined, db)
    recordHostSubscriber('ch-aud', ID_B, undefined, db)
    forgetHostSubscriber('ch-aud', ID_A, db)
    expect(countHostSubscribers('ch-aud', db)).toBe(1)
  })
})

describe('serving records reach', () => {
  it('counts a live channel when the fetch presents an id', () => {
    const { db } = freshDb()
    hosted(db)
    serveHostedChannelManifest({ channelId: 'ch-aud', subscriberId: ID_A })
    expect(countHostSubscribers('ch-aud', db)).toBe(1)
  })

  it('does not count a closed channel, and never counts a dead link', () => {
    const { db } = freshDb()
    const manifest = hosted(db)
    setHostedChannelManifest(closeChannel(manifest, '2026-02-01T00:00:00Z'), db)
    const res = serveHostedChannelManifest({ channelId: 'ch-aud', subscriberId: ID_B })
    expect(res.status).toBe(410)
    expect(countHostSubscribers('ch-aud', db)).toBe(0)
  })
})

describe('the subscription keeps its own id', () => {
  it('generates once and then stays the same', () => {
    const { db, raw } = freshDb()
    hosted(db)
    raw
      .prepare(
        `INSERT INTO "share_channel_subscriptions" (channel_id, local_version, subscribed_at, title, author_handle, content_type, visibility, seen_version)
         VALUES ('ch-aud', 1, '2026-01-02T00:00:00Z', 'Reach Deck', 'heron', 'deck', 'link', 1)`,
      )
      .run()
    const first = ensureSubscriberId('ch-aud', { database: raw })
    const second = ensureSubscriberId('ch-aud', { database: raw })
    expect(first).toBeTruthy()
    expect(first).toBe(second)
    expect(first?.includes('@')).toBe(false)
  })

  it('returns null for a subscription that does not exist', () => {
    const { raw } = freshDb()
    expect(ensureSubscriberId('nope', { database: raw })).toBeNull()
  })
})
