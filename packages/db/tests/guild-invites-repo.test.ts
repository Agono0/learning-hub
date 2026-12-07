import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, beforeAll, describe, expect, it } from 'vitest'
import {
  createGuild,
  createGuildInvite,
  decideGuildJoinRequest,
  guildInvites,
  guildJoinRequests,
  guildMembers,
  guildWaitlist,
  guilds,
  initDb,
  joinGuildByCode,
  leaveGuildChecked,
  listGuildInvites,
  revokeGuildInvite,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { eq } from 'drizzle-orm'

let db: LearningHubDB
let guildId: number
const digest = (c: string) => `d:${c}`
let n = 0
const rnd = (seed: number) => Array.from({ length: 8 }, (_, i) => seed + i)
const invite = (over: Partial<Parameters<typeof createGuildInvite>[0]> = {}) => {
  n += 1
  return createGuildInvite(
    {
      guildId,
      byAlias: 'boss',
      lifetimeMs: 3_600_000,
      id: `inv${n}`,
      randoms: rnd(n * 8),
      digest,
      now: 1000,
      ...over,
    },
    db,
  )
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ginv-')), 'g.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(guildWaitlist).run()
  db.delete(guildJoinRequests).run()
  db.delete(guildInvites).run()
  db.delete(guildMembers).run()
  db.delete(guilds).run()
  guildId = createGuild({ name: `G${n++}`, tag: 'tag', leaderAlias: 'boss' }).id
})

describe('invites', () => {
  it('creates once with the code shown only at creation, and only for a leader or officer', () => {
    const r = invite()
    expect(r.ok && r.code).toHaveLength(8)
    const rows = db.select().from(guildInvites).all()
    expect(rows[0]!.codeDigest).toBe(digest(r.ok ? r.code : ''))
    expect(JSON.stringify(rows)).not.toContain(r.ok ? `"${r.code}"` : 'x')
    expect(invite({ byAlias: 'stranger' })).toEqual({ ok: false, error: { code: 'not_allowed' } })
    expect(invite({ guildId: 9999 })).toEqual({ ok: false, error: { code: 'no_guild' } })
  })
  it('refuses a sixth active invite and a lifetime under 60 seconds', () => {
    for (let i = 0; i < 5; i++) expect(invite().ok).toBe(true)
    expect(invite()).toMatchObject({ ok: false, error: { code: 'too_many_active', max: 5 } })
    expect(invite({ lifetimeMs: 59_000 })).toMatchObject({
      ok: false,
      error: { code: 'lifetime_too_short' },
    })
  })
  it('lists without codes for leaders and officers and not for members', () => {
    invite()
    createGuildInvite(
      {
        guildId,
        byAlias: 'boss',
        lifetimeMs: 60_000,
        id: 'x',
        randoms: rnd(500),
        digest,
        now: 1000,
      },
      db,
    )
    expect(listGuildInvites(guildId, 'boss', 2000, db)).toHaveLength(2)
    db.insert(guildMembers).values({ guildId, alias: 'm', role: 'member' }).run()
    expect(listGuildInvites(guildId, 'm', 2000, db)).toBeNull()
  })
})

describe('joining', () => {
  it('joins by code, with a one-use limit, and gives one not found for everything else', () => {
    const r = invite()
    if (!r.ok) throw new Error('x')
    const args = (alias: string, typed: string) => ({
      alias,
      typedCode: typed,
      digest,
      requestId: `r-${alias}`,
      now: 2000,
    })
    expect(joinGuildByCode(args('ann', ` ${r.code.toLowerCase()} `), db)).toEqual({
      result: 'joined',
      guildId,
    })
    expect(joinGuildByCode(args('bob', r.code), db)).toEqual({ result: 'not_found' })
    expect(joinGuildByCode(args('bob', 'ZZZZZZZZ'), db)).toEqual({ result: 'not_found' })
    expect(db.select().from(guildMembers).where(eq(guildMembers.alias, 'ann')).get()?.role).toBe(
      'member',
    )
  })
  it('says already member rather than an error', () => {
    const r = invite({ maxUses: 5 })
    if (!r.ok) throw new Error('x')
    joinGuildByCode({ alias: 'ann', typedCode: r.code, digest, requestId: 'a', now: 2000 }, db)
    expect(
      joinGuildByCode({ alias: 'ann', typedCode: r.code, digest, requestId: 'b', now: 2001 }, db),
    ).toEqual({
      result: 'already_member',
    })
  })
  it('refuses an expired and a revoked invite', () => {
    const r = invite({ lifetimeMs: 60_000 })
    if (!r.ok) throw new Error('x')
    expect(
      joinGuildByCode(
        { alias: 'a', typedCode: r.code, digest, requestId: 'a', now: 1000 + 60_000 },
        db,
      ),
    ).toEqual({
      result: 'not_found',
    })
    const r2 = invite()
    if (!r2.ok) throw new Error('x')
    expect(revokeGuildInvite(r2.inviteId, 'stranger', 1500, db)).toBe(false)
    expect(revokeGuildInvite(r2.inviteId, 'boss', 1500, db)).toBe(true)
    expect(
      joinGuildByCode({ alias: 'a', typedCode: r2.code, digest, requestId: 'a', now: 1600 }, db),
    ).toEqual({
      result: 'not_found',
    })
  })
  it('queues at the member limit with a position instead of an error', () => {
    db.update(guilds).set({ memberLimit: 1 }).where(eq(guilds.id, guildId)).run()
    const r = invite({ maxUses: 5 })
    if (!r.ok) throw new Error('x')
    expect(
      joinGuildByCode({ alias: 'a', typedCode: r.code, digest, requestId: 'a', now: 2000 }, db),
    ).toEqual({
      result: 'waiting',
      position: 0,
    })
    expect(
      joinGuildByCode({ alias: 'b', typedCode: r.code, digest, requestId: 'b', now: 2001 }, db),
    ).toEqual({
      result: 'waiting',
      position: 1,
    })
    expect(
      joinGuildByCode({ alias: 'a', typedCode: r.code, digest, requestId: 'c', now: 2002 }, db),
    ).toEqual({
      result: 'waiting',
      position: 0,
    })
  })
})

describe('approval and leaving', () => {
  it('turns a join into a request that only a leader or officer decides, once', () => {
    db.update(guilds).set({ joinApproval: true }).where(eq(guilds.id, guildId)).run()
    const r = invite({ role: 'officer', maxUses: 5 })
    if (!r.ok) throw new Error('x')
    const first = joinGuildByCode(
      { alias: 'a', typedCode: r.code, digest, requestId: 'req1', now: 2000 },
      db,
    )
    expect(first).toEqual({ result: 'pending', requestId: 'req1' })
    expect(
      joinGuildByCode({ alias: 'a', typedCode: r.code, digest, requestId: 'req2', now: 2001 }, db),
    ).toEqual({
      result: 'already_pending',
      requestId: 'req1',
    })
    db.insert(guildMembers).values({ guildId, alias: 'plain', role: 'member' }).run()
    expect(decideGuildJoinRequest('req1', 'plain', 'approved', 3000, undefined, db)).toEqual({
      ok: false,
      error: { code: 'not_allowed' },
    })
    expect(decideGuildJoinRequest('req1', 'boss', 'approved', 3000, undefined, db)).toEqual({
      ok: true,
      state: 'approved',
    })
    expect(db.select().from(guildMembers).where(eq(guildMembers.alias, 'a')).get()?.role).toBe(
      'officer',
    )
    expect(decideGuildJoinRequest('req1', 'boss', 'declined', 3001, undefined, db)).toMatchObject({
      ok: false,
    })
    expect(decideGuildJoinRequest('nope', 'boss', 'approved', 3001, undefined, db)).toEqual({
      ok: false,
      error: { code: 'unknown_request' },
    })
  })
  it('keeps the sole leader until a successor is named', () => {
    db.insert(guildMembers).values({ guildId, alias: 'heir', role: 'member' }).run()
    expect(leaveGuildChecked('boss', undefined, db)).toEqual({
      ok: false,
      error: { code: 'sole_leader', mustNameSuccessor: true },
    })
    expect(leaveGuildChecked('boss', 'ghost', db).ok).toBe(false)
    expect(leaveGuildChecked('boss', 'heir', db)).toEqual({ ok: true, liveGroupShares: [] })
    expect(db.select().from(guildMembers).where(eq(guildMembers.alias, 'heir')).get()?.role).toBe(
      'leader',
    )
    expect(leaveGuildChecked('nobody', undefined, db)).toEqual({
      ok: false,
      error: { code: 'not_a_member' },
    })
  })
})
