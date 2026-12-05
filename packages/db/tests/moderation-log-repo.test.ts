/** The moderation log repo: append-only rows, the guild view and the owner's reduced view. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/moderation-log')
let db: import('../src/index').LearningHubDB
let gid = 0
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const row = (extra: Record<string, unknown> = {}) => ({
  id: `m${Math.random().toString(36).slice(2, 8)}`,
  guildId: gid,
  actorId: 'lea',
  actorRole: 'senior_moderator',
  targetKind: 'member',
  targetId: 'ann',
  kind: 'warn',
  reason: 'spamming the room',
  ...extra,
})

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-modlog-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/moderation-log')
  const { moderationLog } = await import('../src/schema')
  db.delete(moderationLog).run()
  const G = await import('../src/repos/guilds')
  const made = G.createGuild({
    name: `Mod Log ${Math.random().toString(36).slice(2, 8)}`,
    tag: 'ML',
    leaderAlias: 'lea',
  })
  gid = made.id
  G.joinGuild(gid, 'ann')
})

describe('moderation log', () => {
  it('appends a row for every action and reads it back in order', () => {
    expect(R.appendLog(row({ id: 'a1' }), NOW, db).ok).toBe(true)
    expect(
      R.appendLog(row({ id: 'a2', kind: 'remove_message', before: '{}', after: '{}' }), NOW + 1, db)
        .ok,
    ).toBe(true)
    const log = R.logForGuild(gid, 'lea', db)
    expect(log!.map((e) => e.id)).toEqual(['a1', 'a2'])
  })

  it('refuses a row with no reason, and an unknown kind', () => {
    expect(R.appendLog(row({ reason: '  ' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'reason_required' },
    })
    expect(R.appendLog(row({ kind: 'made_up' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'bad_kind' },
    })
  })

  it('keeps suspension to a senior moderator', () => {
    expect(R.appendLog(row({ kind: 'suspend', actorRole: 'moderator' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'senior_only' },
    })
  })

  it('shows the log only to a member who may remove messages', () => {
    R.appendLog(row({ id: 'a1' }), NOW, db)
    expect(R.logForGuild(gid, 'ann', db)).toBeNull()
    expect(R.canReadLog(gid, 'lea', db)).toBe(true)
    expect(R.canReadLog(gid, 'ann', db)).toBe(false)
  })

  it('gives the account owner their own rows with the actor reduced', () => {
    R.appendLog(row({ id: 'a1' }), NOW, db)
    R.appendLog(row({ id: 'a2', targetId: 'bob' }), NOW, db)
    const mine = R.logForAccount(gid, 'ann', db)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.actorRef).toBe('lea')
    expect(Object.keys(mine[0]!)).not.toContain('actorId')
  })

  it('writes a row when a moderator reads a reported snapshot', () => {
    const read = R.readSnapshot(
      { id: 'a3', guildId: gid, actorId: 'lea', targetKind: 'message', targetId: 'msg-1' },
      NOW,
      db,
    )
    expect(read.ok).toBe(true)
    const log = R.logForGuild(gid, 'lea', db)!
    expect(log.map((e) => e.kind)).toContain('snapshot_read')
    expect(
      R.readSnapshot(
        { id: 'a4', guildId: gid, actorId: 'ann', targetKind: 'message', targetId: 'msg-1' },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'not_moderator' } })
  })

  it('has no update or delete export', () => {
    const names = Object.keys(R)
    expect(names.some((n) => /^(update|delete|remove)Log/.test(n))).toBe(false)
  })
})
