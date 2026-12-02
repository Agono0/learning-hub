/**
 * Host-side channel close (spec 10.109, WDN-001): the manifest records it, a
 * closed channel takes no further versions, and a subscriber's sync records
 * the mark without touching the copy.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { describe, expect, it } from 'vitest'
import { createChannel } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  closeHostedChannel,
  getHostedChannel,
  hostChannel,
  hostedChannelClosedAt,
  listHostedChannels,
  publishHostedChannelVersion,
} from '../src/repos'
import {
  DbChannelSyncStore,
  listChannelSubscriptions,
  markSubscriptionClosed,
} from '../src/repos/share-channels'
import { syncSubscriptionOverHttp } from '../src/share-channel-sync'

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

const item = (id: string, q: string) => ({ id, content: { question: q, answer: 'a' } })

function hosted(db: LearningHubDB, channelId = 'ch-close') {
  const manifest = createChannel({
    channelId,
    type: 'deck',
    title: 'Close Deck',
    authorHandle: 'heron',
    visibility: 'link',
    items: [item('i1', 'Q1')],
    now: '2026-01-01T00:00:00Z',
  })
  const res = hostChannel(manifest, db)
  expect(res.ok).toBe(true)
  return manifest
}

describe('closing a hosted channel', () => {
  it('records the close on the manifest and the row', () => {
    const { db } = freshDb()
    hosted(db)
    const res = closeHostedChannel('ch-close', '2026-02-01T00:00:00Z', db)
    expect(res.ok).toBe(true)
    expect(res.manifest?.closedAt).toBe('2026-02-01T00:00:00Z')
    expect(getHostedChannel('ch-close', db)?.closedAt).toBe('2026-02-01T00:00:00Z')
    expect(hostedChannelClosedAt('ch-close', db)).toBe('2026-02-01T00:00:00Z')
    expect(listHostedChannels(db)[0]?.closedAt).toBe('2026-02-01T00:00:00Z')
  })

  it('is idempotent', () => {
    const { db } = freshDb()
    hosted(db)
    closeHostedChannel('ch-close', '2026-02-01T00:00:00Z', db)
    const again = closeHostedChannel('ch-close', '2026-03-01T00:00:00Z', db)
    expect(again.manifest?.closedAt).toBe('2026-02-01T00:00:00Z')
    expect(hostedChannelClosedAt('ch-close', db)).toBe('2026-02-01T00:00:00Z')
  })

  it('refuses a new version after the close', () => {
    const { db } = freshDb()
    hosted(db)
    closeHostedChannel('ch-close', '2026-02-01T00:00:00Z', db)
    const res = publishHostedChannelVersion(
      { channelId: 'ch-close', items: [item('i1', 'Q2')], changelog: 'after close' },
      db,
    )
    expect(res.ok).toBe(false)
    expect(res.error).toBe('channel is closed')
    expect(getHostedChannel('ch-close', db)?.currentVersion).toBe(1)
  })

  it('reports an unknown channel instead of inventing one', () => {
    const { db } = freshDb()
    const res = closeHostedChannel('nope', '2026-02-01T00:00:00Z', db)
    expect(res.ok).toBe(false)
  })
})

describe('a subscriber meeting a closed channel', () => {
  it('records the mark and keeps the copy untouched', async () => {
    const { db } = freshDb()
    const store = new DbChannelSyncStore()
    const manifest = hosted(db, 'ch-sub')
    store.saveSubscription({
      channelId: 'ch-sub',
      localVersion: manifest.currentVersion,
      subscribedAt: '2026-01-02T00:00:00Z',
      lastSyncAt: null,
    })
    closeHostedChannel('ch-sub', '2026-02-01T00:00:00Z', db)

    const fetchFn = async () =>
      new Response(JSON.stringify({ closed: true, message: 'This deck is no longer shared.' }), {
        status: 410,
        headers: { 'content-type': 'application/json' },
      })
    const record = await syncSubscriptionOverHttp(
      store,
      'ch-sub',
      'https://host.example',
      fetchFn as never,
    )
    expect(record.outcome).toBe('failed')
    expect(record.errorCode).toBe('closed')
    expect(record.errorMessage).toBe('the publisher ended this share')
    expect(store.getSubscription('ch-sub')?.localVersion).toBe(manifest.currentVersion)
  })

  it('writes the mark on the subscription row without touching items', () => {
    const { db, raw } = freshDb()
    const store = new DbChannelSyncStore()
    hosted(db, 'ch-mark')
    store.saveSubscription({
      channelId: 'ch-mark',
      localVersion: 1,
      subscribedAt: '2026-01-02T00:00:00Z',
      lastSyncAt: null,
    })
    markSubscriptionClosed('ch-mark', '2026-02-01T00:00:00Z', { database: raw })
    const row = raw
      .prepare('SELECT closed_at FROM "share_channel_subscriptions" WHERE channel_id = ?')
      .get('ch-mark') as { closed_at?: string } | undefined
    expect(row?.closed_at).toBe('2026-02-01T00:00:00Z')
    // The list the deck UI reads carries the mark, so the panel can say the
    // publisher ended the share instead of offering a check that will fail.
    const listed = listChannelSubscriptions({ database: raw }).find(
      (r) => r.channelId === 'ch-mark',
    )
    expect(listed?.closedAt).toBe('2026-02-01T00:00:00Z')
  })
})
