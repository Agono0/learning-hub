/**
 * A channel cannot outlive its deck (spec 10.109 rule 6).
 *
 * Deleting a published deck closes the channels it was published to, in the
 * same act, so no link stays alive pointing at content that no longer exists.
 * A channel published from nowhere keeps its own close path.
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
  closeHostedChannelsForDeck,
  getHostedChannel,
  hostChannel,
  hostedChannelsForDeck,
  setHostedChannelSourceDeck,
} from '../src/repos'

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

function hosted(db: LearningHubDB, channelId: string) {
  const manifest = createChannel({
    channelId,
    type: 'deck',
    title: `Channel ${channelId}`,
    authorHandle: 'heron',
    visibility: 'link',
    items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
    now: '2026-01-01T00:00:00Z',
  })
  expect(hostChannel(manifest, db).ok).toBe(true)
  return manifest
}

describe('a channel remembers its deck', () => {
  it('records the source deck and lists by it', () => {
    const { db } = freshDb()
    hosted(db, 'ch-a')
    hosted(db, 'ch-b')
    expect(setHostedChannelSourceDeck('ch-a', 42, db).ok).toBe(true)
    const found = hostedChannelsForDeck(42, db)
    expect(found.map((c) => c.channelId)).toEqual(['ch-a'])
    expect(found[0]?.title).toBe('Channel ch-a')
    expect(found[0]?.closedAt).toBeNull()
  })

  it('reports nothing for a deck that never published', () => {
    const { db } = freshDb()
    expect(hostedChannelsForDeck(7, db)).toEqual([])
  })
})

describe('deleting a deck closes its channels', () => {
  it('closes every open channel of that deck and reports them', () => {
    const { db } = freshDb()
    hosted(db, 'ch-a')
    hosted(db, 'ch-b')
    hosted(db, 'ch-other')
    setHostedChannelSourceDeck('ch-a', 9, db)
    setHostedChannelSourceDeck('ch-b', 9, db)
    setHostedChannelSourceDeck('ch-other', 10, db)

    const { closed } = closeHostedChannelsForDeck(9, '2026-02-01T00:00:00Z', db)
    expect(closed.sort()).toEqual(['ch-a', 'ch-b'])
    expect(getHostedChannel('ch-a', db)?.closedAt).toBe('2026-02-01T00:00:00Z')
    expect(getHostedChannel('ch-other', db)?.closedAt).toBeUndefined()
  })

  it('leaves an already-closed channel with the time the publisher acted', () => {
    const { db } = freshDb()
    hosted(db, 'ch-a')
    setHostedChannelSourceDeck('ch-a', 9, db)
    closeHostedChannel('ch-a', '2026-01-15T00:00:00Z', db)
    const { closed } = closeHostedChannelsForDeck(9, '2026-02-01T00:00:00Z', db)
    expect(closed).toEqual([])
    expect(getHostedChannel('ch-a', db)?.closedAt).toBe('2026-01-15T00:00:00Z')
  })
})
