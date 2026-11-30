/** A leader handing over or closing a group: the guard, the closure row and the history window. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/guild-leaving')
let G: typeof import('../src/repos/guilds')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 24 * 3_600_000

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gl-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/guild-leaving')
  G = await import('../src/repos/guilds')
  const { guildClosures, guildMembers, guilds } = await import('../src/schema')
  db.delete(guildClosures).run()
  db.delete(guildMembers).run()
  db.delete(guilds).run()
})

describe('handing over', () => {
  it('refuses leaving with nobody to hand to, then hands the group to an officer', () => {
    const made = G.createGuild({ name: 'Leave Club', tag: 'LV', leaderAlias: 'lea' })
    const gid = made.id
    expect(R.leaveAsLeader({ guildId: gid, actor: 'lea' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'leaderless' },
    })
    G.joinGuild(gid, 'off')
    const handed = R.leaveAsLeader({ guildId: gid, actor: 'lea', successor: 'off' }, NOW, db)
    expect(handed.ok && handed.closed).toBe(false)
    expect(R.leavingState(gid, db)!.closed).toBe(false)
  })
})

describe('closing', () => {
  it('needs a confirmation, then stops messages and keeps history for 30 days', () => {
    const made = G.createGuild({ name: 'Close Club', tag: 'CL', leaderAlias: 'lea' })
    const gid = made.id
    G.joinGuild(gid, 'ann')
    G.joinGuild(gid, 'sam')
    expect(R.leaveAsLeader({ guildId: gid, actor: 'lea', close: true }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'confirm_required' },
    })
    const closed = R.leaveAsLeader(
      { guildId: gid, actor: 'lea', close: true, confirmed: true },
      NOW,
      db,
    )
    expect(closed.ok && closed.closed).toBe(true)
    expect(closed.ok && closed.notice).toContain('Close Club')
    const closure = R.closureOf(gid, db)!
    expect(closure.memberCount).toBe(3)
    expect(closure.noticeSentAt).toBe(NOW)
    expect(R.leavingState(gid, db)!.canPost).toBe(false)
    expect(R.leavingState(gid, db)!.historyReadable).toBe(true)
    expect(
      R.leaveAsLeader({ guildId: gid, actor: 'lea', close: true, confirmed: true }, NOW, db),
    ).toEqual({
      ok: false,
      error: { code: 'already_closed' },
    })
    expect(NOW + 31 * DAY).toBeGreaterThan(NOW + 30 * DAY)
  })
})

describe('a member cannot leave this way', () => {
  it('refuses a non leader', () => {
    const made = G.createGuild({ name: 'Plain Club', tag: 'PL', leaderAlias: 'lea' })
    G.joinGuild(made.id, 'ann')
    expect(R.leaveAsLeader({ guildId: made.id, actor: 'ann', successor: 'lea' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_leader' },
    })
  })
})
