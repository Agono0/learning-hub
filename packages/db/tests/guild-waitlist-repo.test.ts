/** Guild member limit and waiting list storage (spec SOC-1607). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { OFFER_WINDOW_MS } from '@learning-hub/core/groups'
import {
  acceptOfferedPlace,
  createGuild,
  getDb,
  guildMembers,
  guildWaitlist,
  initDb,
  joinGuildWithWaitlist,
  leaveGuild,
  leaveWaitlistFor,
  listWaitlist,
  offeredPlaces,
  setDb,
  setGuildMemberLimit,
  sweepWaitlist,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-wait-')), 'w.db') })
  setDb(db)
})

const fresh = (name: string, tag: string) => createGuild({ name, tag, leaderAlias: 'lea' }).id

describe('waitlist repo', () => {
  it('keeps a line in arrival order and counts places', () => {
    const gid = fresh('Line One', 'L1')
    expect(setGuildMemberLimit(gid, 'lea', 2, 1_000).ok).toBe(true)
    expect(joinGuildWithWaitlist(gid, 'ann', 1_001)).toMatchObject({ ok: true, result: 'joined' })
    expect(joinGuildWithWaitlist(gid, 'bob', 1_002)).toMatchObject({
      ok: true,
      result: 'waiting',
      position: 0,
    })
    expect(joinGuildWithWaitlist(gid, 'cat', 1_003)).toMatchObject({
      ok: true,
      result: 'waiting',
      position: 1,
    })
    const list = listWaitlist(gid, 1_004)!
    expect(list.memberCount).toBe(2)
    expect(list.limit).toBe(2)
    expect(list.rows.map((r) => r.alias)).toEqual(['bob', 'cat'])
  })

  it('offers a freed place, holds it for the window, then releases it', () => {
    const gid = fresh('Line Two', 'L2')
    setGuildMemberLimit(gid, 'lea', 2, 2_000)
    joinGuildWithWaitlist(gid, 'bob', 2_001)
    joinGuildWithWaitlist(gid, 'cat', 2_002)

    leaveGuild('lea')
    sweepWaitlist(gid, 2_100)
    expect(offeredPlaces(gid)).toEqual(['cat'])

    // The offer is not taken, so it lapses and the person leaves the line.
    sweepWaitlist(gid, 2_100 + OFFER_WINDOW_MS + 1)
    expect(offeredPlaces(gid)).toEqual([])
    expect(listWaitlist(gid, 2_100 + OFFER_WINDOW_MS + 2)!.rows).toEqual([])
  })

  it('takes an offered place and refuses one that was never offered', () => {
    const gid = fresh('Line Three', 'L3')
    setGuildMemberLimit(gid, 'lea', 2, 3_000)
    joinGuildWithWaitlist(gid, 'bob', 3_001)
    joinGuildWithWaitlist(gid, 'cat', 3_002)
    expect(acceptOfferedPlace(gid, 'cat', 3_003)).toEqual({
      ok: false,
      error: { code: 'not_offered' },
    })
    leaveGuild('lea')
    sweepWaitlist(gid, 3_100)
    expect(acceptOfferedPlace(gid, 'cat', 3_101)).toEqual({ ok: true })
    expect(listWaitlist(gid, 3_102)!.memberCount).toBe(2)
    expect(listWaitlist(gid, 3_103)!.rows).toEqual([])
  })

  it('admits in order when the limit goes up, and only a leader may set it', () => {
    const gid = fresh('Line Four', 'L4')
    setGuildMemberLimit(gid, 'lea', 2, 4_000)
    joinGuildWithWaitlist(gid, 'ann', 4_001)
    joinGuildWithWaitlist(gid, 'bob', 4_002)
    joinGuildWithWaitlist(gid, 'cat', 4_003)
    expect(setGuildMemberLimit(gid, 'ann', 5, 4_004)).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    })
    expect(setGuildMemberLimit(gid, 'lea', 4, 4_005)).toMatchObject({
      ok: true,
      admitted: ['bob', 'cat'],
    })
    expect(listWaitlist(gid, 4_006)!.rows).toEqual([])
  })

  it('leaves the line, and a removed limit admits everyone waiting', () => {
    const gid = fresh('Line Five', 'L5')
    setGuildMemberLimit(gid, 'lea', 2, 5_000)
    joinGuildWithWaitlist(gid, 'ann', 5_001)
    joinGuildWithWaitlist(gid, 'bob', 5_002)
    joinGuildWithWaitlist(gid, 'cat', 5_003)
    expect(leaveWaitlistFor(gid, 'bob')).toBe(true)
    expect(leaveWaitlistFor(gid, 'bob')).toBe(false)
    expect(setGuildMemberLimit(gid, 'lea', null, 5_004)).toMatchObject({
      ok: true,
      admitted: ['cat'],
    })
    expect(listWaitlist(gid, 5_005)!.limit).toBeNull()
    const line = getDb().select().from(guildWaitlist).where(eq(guildWaitlist.guildId, gid)).all()
    expect(line).toEqual([])
    const members = getDb().select().from(guildMembers).where(eq(guildMembers.guildId, gid)).all()
    expect(members.map((m) => m.alias).sort()).toEqual(['ann', 'cat', 'lea'])
  })

  it('refuses a limit under two and an unknown guild', () => {
    const gid = fresh('Line Six', 'L6')
    expect(setGuildMemberLimit(gid, 'lea', 1, 6_000)).toEqual({
      ok: false,
      error: { code: 'bad_limit' },
    })
    expect(joinGuildWithWaitlist(999_999, 'ann', 6_001)).toEqual({
      ok: false,
      error: { code: 'no_guild' },
    })
  })
})
