import { beforeEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { issueInviteToken } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  hasActiveInvite,
  listChannelInvites,
  registerChannelInvite,
  revokeAllChannelInvites,
  revokeChannelInvite,
} from '../src/repos/share-channel-invites'

const SECRET = 'a-long-enough-secret'
const CHANNEL = 'ch-invites'

function createInMemoryDb(): { db: LearningHubDB; raw: RawSqliteHandle } {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { db, raw }
}

describe('channel invites', () => {
  let db: LearningHubDB
  let raw: RawSqliteHandle

  beforeEach(() => {
    ;({ db, raw } = createInMemoryDb())
  })

  it('registers, lists and checks an invite by hash', () => {
    const token = issueInviteToken(CHANNEL, SECRET)
    const registered = registerChannelInvite({
      channelId: CHANNEL,
      token,
      label: 'group A',
      database: db,
    })
    expect(registered.ok).toBe(true)
    expect(registered.tokenHash).toHaveLength(64)

    const rows = listChannelInvites(CHANNEL, db)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ label: 'group A', revokedAt: null })
    // The token itself is never stored.
    expect(JSON.stringify(rows)).not.toContain(token)

    expect(hasActiveInvite(CHANNEL, token, db)).toBe(true)
    expect(hasActiveInvite(CHANNEL, issueInviteToken(CHANNEL, 'another-secret-value'), db)).toBe(
      false,
    )
    expect(hasActiveInvite('ch-other', token, db)).toBe(false)
    expect(hasActiveInvite(CHANNEL, 'not-a-token', db)).toBe(false)
  })

  it('refuses a token that is not in the current format', () => {
    const result = registerChannelInvite({ channelId: CHANNEL, token: 'lh1.abcdef', database: db })
    expect(result.ok).toBe(false)
    expect(listChannelInvites(CHANNEL, db)).toEqual([])
  })

  it('revokes one invite without touching the others', () => {
    const first = issueInviteToken(CHANNEL, SECRET)
    const second = issueInviteToken(CHANNEL, 'another-secret-value')
    registerChannelInvite({ channelId: CHANNEL, token: first, label: 'first', database: db })
    registerChannelInvite({ channelId: CHANNEL, token: second, label: 'second', database: db })

    const firstHash = listChannelInvites(CHANNEL, db).find((r) => r.label === 'first')!.tokenHash
    const revoked = revokeChannelInvite({ channelId: CHANNEL, tokenHash: firstHash, database: db })
    expect(revoked.revoked).toBe(1)
    expect(hasActiveInvite(CHANNEL, first, db)).toBe(false)
    expect(hasActiveInvite(CHANNEL, second, db)).toBe(true)
  })

  it('revokes every active invite at once', () => {
    const first = issueInviteToken(CHANNEL, SECRET)
    const second = issueInviteToken(CHANNEL, 'another-secret-value')
    registerChannelInvite({ channelId: CHANNEL, token: first, database: db })
    registerChannelInvite({ channelId: CHANNEL, token: second, database: db })
    const result = revokeAllChannelInvites({ channelId: CHANNEL, database: db })
    expect(result.revoked).toBe(2)
    expect(hasActiveInvite(CHANNEL, first, db)).toBe(false)
    expect(hasActiveInvite(CHANNEL, second, db)).toBe(false)
  })

  it('re-registering a revoked invite makes it active again', () => {
    const token = issueInviteToken(CHANNEL, SECRET)
    registerChannelInvite({ channelId: CHANNEL, token, database: db })
    const hash = listChannelInvites(CHANNEL, db)[0]!.tokenHash
    revokeChannelInvite({ channelId: CHANNEL, tokenHash: hash, database: db })
    registerChannelInvite({ channelId: CHANNEL, token, database: db })
    expect(hasActiveInvite(CHANNEL, token, db)).toBe(true)
    expect(listChannelInvites(CHANNEL, db)).toHaveLength(1)
  })

  it('runs the new migrations idempotently', () => {
    const first = runMigrations(raw, MIGRATIONS)
    expect(first.version).toBeGreaterThanOrEqual(39)
    const second = runMigrations(raw, MIGRATIONS)
    expect(second.applied).toEqual([])
  })
})
