import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createGuild,
  demoteMember,
  guildMembers,
  guildModLog,
  guildMutes,
  guilds,
  initDb,
  joinGuild,
  listGuildModLog,
  mayPostInGuild,
  muteMember,
  myGuildStanding,
  promoteMember,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let g: number
let n = 0
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-roles-')), 'r.db') })
  setDb(db)
})
beforeEach(() => {
  db.delete(guildModLog).run()
  db.delete(guildMutes).run()
  db.delete(guildMembers).run()
  db.delete(guilds).run()
  g = createGuild({ name: `R${n++}`, tag: 'rr', leaderAlias: 'lea' }).id
  joinGuild(g, 'off')
  joinGuild(g, 'mem')
})

describe('roles', () => {
  it('promotes, logs, and refuses a non leader', () => {
    expect(promoteMember(g, 'mem', 'off', 'officer', 1).ok).toBe(false)
    const r = promoteMember(g, 'lea', 'off', 'officer', 2)
    expect(r.ok && r.change.announce).toBe('off is now officer.')
    expect(listGuildModLog(g, 'off')![0]).toMatchObject({
      actor: 'lea',
      action: 'promote_officer',
      target: 'off',
    })
  })
  it('refuses demoting the only leader, then demotes an officer without an announcement', () => {
    expect(demoteMember(g, 'lea', 'lea', 3)).toEqual({
      ok: false,
      error: { code: 'last_leader', fix: 'promote_someone_first' },
    })
    promoteMember(g, 'lea', 'off', 'officer', 4)
    const d = demoteMember(g, 'lea', 'off', 5)
    expect(d.ok && d.change.announce).toBeNull()
    expect(myGuildStanding(g, 'off', 6)!.role).toBe('member')
  })
  it('keeps the log when a role changes', () => {
    promoteMember(g, 'lea', 'off', 'officer', 1)
    muteMember({ guildId: g, actor: 'off', target: 'mem', period: '1h', id: 'm1', now: 2 })
    demoteMember(g, 'lea', 'off', 3)
    expect(listGuildModLog(g, 'lea')!.map((r) => r.action)).toEqual([
      'demote',
      'mute',
      'promote_officer',
    ])
    expect(listGuildModLog(g, 'mem')).toBeNull()
  })
})

describe('mutes', () => {
  it('blocks posting at 59 minutes, allows at 61, and never blocks reading standing', () => {
    promoteMember(g, 'lea', 'off', 'officer', 0)
    const r = muteMember({
      guildId: g,
      actor: 'off',
      target: 'mem',
      period: '1h',
      id: 'm1',
      now: 0,
    })
    expect(r.ok).toBe(true)
    expect(mayPostInGuild(g, 'mem', 59 * 60_000)).toBe(false)
    expect(mayPostInGuild(g, 'mem', 61 * 60_000)).toBe(true)
    expect(myGuildStanding(g, 'mem', 60_000)!.mutedUntil).toBe(3_600_000)
    expect(myGuildStanding(g, 'mem', 61 * 60_000)!.mutedUntil).toBeNull()
  })
  it('refuses a plain member muting and an unknown period', () => {
    expect(
      muteMember({ guildId: g, actor: 'mem', target: 'off', period: '1h', id: 'x', now: 0 }).ok,
    ).toBe(false)
    expect(
      muteMember({ guildId: g, actor: 'lea', target: 'mem', period: 'forever', id: 'y', now: 0 })
        .ok,
    ).toBe(false)
  })
})
