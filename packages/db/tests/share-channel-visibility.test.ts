/**
 * VTB-430: a later publish can change who can subscribe (invite to link and back).
 * (Host-side close is in share-channel-close.test.ts; this file reuses its setup.) Host-side channel close (spec 10.109, WDN-001): the manifest records it, a
 * closed channel takes no further versions, and a subscriber's sync records
 * the mark without touching the copy.
 */
import { W } from './helpers/template-words'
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

describe('publishing with a visibility change', () => {
  it('moves an invite channel to link and back, and keeps it when none is given', () => {
    const { db } = freshDb()
    const manifest = createChannel({
      channelId: 'vis-one',
      type: 'template',
      title: 'Vis',
      authorHandle: 'heron',
      visibility: 'invite',
      items: [item('i1', 'Q1')],
      now: '2026-01-01T00:00:00Z',
    })
    expect(hostChannel(manifest, db).ok).toBe(true)
    const keep = publishHostedChannelVersion(
      { channelId: 'vis-one', items: [item('i1', 'Q2')], changelog: 'two' },
      db,
    )
    expect(keep.manifest?.visibility).toBe('invite')
    const widen = publishHostedChannelVersion(
      { channelId: 'vis-one', items: [item('i1', 'Q3')], changelog: 'three', visibility: W.link },
      db,
    )
    expect(widen.manifest?.visibility).toBe(W.link)
    expect(getHostedChannel('vis-one', db)?.visibility).toBe(W.link)
    const narrow = publishHostedChannelVersion(
      { channelId: 'vis-one', items: [item('i1', 'Q4')], changelog: 'four', visibility: 'invite' },
      db,
    )
    expect(narrow.manifest?.visibility).toBe('invite')
    expect(getHostedChannel('vis-one', db)?.currentVersion).toBe(4)
  })
})
