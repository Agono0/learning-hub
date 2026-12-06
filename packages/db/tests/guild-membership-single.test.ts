/** One guild per person: every join path moves them, and "my guild" has one answer (#3804). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createGuild,
  createGuildInvite,
  getMyGuildMembership,
  guildMembers,
  initDb,
  joinGuildByCode,
  listMyGuildMemberships,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const digest = (c: string) => `d:${c}`
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-gone-')), 'g.db') })
  setDb(db)
})

describe('a person in two guilds', () => {
  it('moves to the guild whose invite they redeem, leaving one row', () => {
    const a = createGuild({ name: 'A', tag: 'AA', leaderAlias: 'leadA' })
    const b = createGuild({ name: 'B', tag: 'BB', leaderAlias: 'leadB' })
    const code = (guildId: number, id: string, seed: number) => {
      const r = createGuildInvite(
        {
          guildId,
          byAlias: guildId === a.id ? 'leadA' : 'leadB',
          lifetimeMs: 3_600_000,
          id,
          randoms: Array.from({ length: 8 }, (_, i) => seed + i),
          digest,
          maxUses: 5,
          now: 1000,
        },
        db,
      )
      if (!r.ok) throw new Error('invite')
      return r.code
    }
    const join = (alias: string, typedCode: string, requestId: string) =>
      joinGuildByCode({ alias, typedCode, digest, requestId, now: 2000 }, db)
    expect(join('ann', code(a.id, 'ia', 3), 'r1')).toEqual({ result: 'joined', guildId: a.id })
    expect(join('ann', code(b.id, 'ib', 40), 'r2')).toEqual({ result: 'joined', guildId: b.id })

    expect(
      db
        .select()
        .from(guildMembers)
        .all()
        .filter((r) => r.alias === 'ann'),
    ).toHaveLength(1)
    expect(getMyGuildMembership('ann')?.guildId).toBe(b.id)
  })

  it('refuses a second row for one alias, so "my guild" has one answer', () => {
    const a = createGuild({ name: 'C', tag: 'CC', leaderAlias: 'leadC' })
    const b = createGuild({ name: 'D', tag: 'DD', leaderAlias: 'leadD' })
    db.insert(guildMembers)
      .values({ guildId: a.id, alias: 'zoe', role: 'member', xpContributed: 0 })
      .run()
    // The rule used to be kept only by the join paths (#3916 made the read pick the newest row).
    // Migration 729 makes the database keep it: a second row cannot be written at all.
    expect(() =>
      db
        .insert(guildMembers)
        .values({ guildId: b.id, alias: 'zoe', role: 'member', xpContributed: 0 })
        .run(),
    ).toThrow(/UNIQUE/)
    expect(listMyGuildMemberships('zoe').map((m) => m.guildId)).toEqual([a.id])
    expect(getMyGuildMembership('zoe')?.guildId).toBe(a.id)
  })
})
