/**
 * Party raids and event results (SOC-1404, SOC-1406) at the store: the limit is read from the one
 * constant, a full raid refuses the join and names the limit, a stored state that fails validation is
 * refused rather than repaired, and an ended event keeps the result it wrote.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/party-raids')
let db: import('../src/index').LearningHubDB

const member = (n: number) => ({ id: `m${n}`, alias: `Member ${n}` })

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pr-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/party-raids')
  const { partyRaids, eventResults } = await import('../src/schema')
  db.delete(eventResults).run()
  db.delete(partyRaids).run()
})

function makeRaid(target = 100): string {
  const created = R.createPartyRaid({ target, database: db })
  if (!created.ok) throw new Error(`create failed: ${created.error.code}`)
  return created.id
}

describe('party raids', () => {
  it('creates a raid and reads it back', () => {
    const id = makeRaid()
    const read = R.getPartyRaid(id, db)
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.record.target).toBe(100)
    expect(read.record.state.members).toHaveLength(0)
  })

  it('refuses a target that is not a positive number', () => {
    const created = R.createPartyRaid({ target: 0, database: db })
    expect(created.ok).toBe(false)
    if (created.ok) return
    expect(created.error).toMatchObject({ code: 'invalid_state' })
  })

  it('reads the limit from the one constant, not from a literal here', async () => {
    const core = await import('@learning-hub/core/community')
    const id = makeRaid()
    const read = R.getPartyRaid(id, db)
    if (!read.ok) throw new Error('read failed')
    expect(core.raidJoinRules(read.record).limit).toBe(core.PARTY_RAID_MEMBER_LIMIT)
  })

  it('fills the party to the limit and then refuses the next join with the limit named', async () => {
    const { PARTY_RAID_MEMBER_LIMIT } = await import('@learning-hub/core/community')
    const id = makeRaid()
    for (let n = 1; n <= PARTY_RAID_MEMBER_LIMIT; n += 1) {
      expect(R.joinPartyRaid(id, member(n), db).ok).toBe(true)
    }
    const over = R.joinPartyRaid(id, member(PARTY_RAID_MEMBER_LIMIT + 1), db)
    expect(over.ok).toBe(false)
    if (over.ok) return
    expect(over.error).toEqual({ code: 'raid_full', limit: PARTY_RAID_MEMBER_LIMIT })
  })

  it('refuses a second join by the same member, and a leave by someone who never joined', () => {
    const id = makeRaid()
    expect(R.joinPartyRaid(id, member(1), db).ok).toBe(true)
    const again = R.joinPartyRaid(id, member(1), db)
    expect(again.ok).toBe(false)
    if (!again.ok) expect(again.error).toEqual({ code: 'already_joined' })
    expect(R.leavePartyRaid(id, 'm1', db).ok).toBe(true)
    const never = R.leavePartyRaid(id, 'm9', db)
    expect(never.ok).toBe(false)
    if (!never.ok) expect(never.error).toEqual({ code: 'not_joined' })
  })

  it('refuses a stored state that fails validation instead of repairing it', async () => {
    const { partyRaids } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    const id = makeRaid()
    db.update(partyRaids).set({ stateJson: '{"nope":true}' }).where(eq(partyRaids.id, id)).run()
    const read = R.getPartyRaid(id, db)
    expect(read.ok).toBe(false)
    if (!read.ok) expect(read.error.code).toBe('invalid_stored_state')
  })

  it('says not_found for an id nobody wrote', () => {
    const read = R.getPartyRaid('raid_missing', db)
    expect(read.ok).toBe(false)
    if (!read.ok) expect(read.error).toEqual({ code: 'not_found' })
  })
})

describe('event results', () => {
  it('writes the result once, with a member count and no member list', () => {
    const id = makeRaid(10)
    R.joinPartyRaid(id, member(1), db)
    const ended = R.endPartyRaid(id, { guildXpBefore: 0, guildXpGained: 10, database: db })
    expect(ended.ok).toBe(true)
    if (!ended.ok) return
    expect(ended.result?.membersJoined).toBe(1)
    expect(Object.keys(ended.result ?? {})).not.toContain('members')
    expect(R.getEventResult(id, db)).toMatchObject({ goal: 10, membersJoined: 1 })
  })

  it('keeps the stored result when the raid is ended a second time', () => {
    const id = makeRaid(10)
    R.joinPartyRaid(id, member(1), db)
    const first = R.endPartyRaid(id, { database: db })
    if (!first.ok) throw new Error('end failed')
    const second = R.endPartyRaid(id, { database: db })
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.result).toBeNull()
    expect(R.getEventResult(id, db)?.membersJoined).toBe(first.result?.membersJoined)
  })

  it('reports an event nobody joined as nobody joining rather than a failure', () => {
    const id = makeRaid(10)
    const ended = R.endPartyRaid(id, { database: db })
    if (!ended.ok) throw new Error('end failed')
    expect(ended.result?.nobodyJoined).toBe(true)
    expect(ended.result?.met).toBe(false)
  })
})

describe('raid workspace scope', () => {
  it('records the workspace a raid was opened in and names it back', () => {
    const a = R.createPartyRaid({ target: 100, workspaceId: 'ws-a', database: db })
    const b = R.createPartyRaid({ target: 100, database: db })
    if (!a.ok || !b.ok) throw new Error('create failed')
    expect(R.getPartyRaidWorkspace(a.id, db)).toBe('ws-a')
    expect(R.getPartyRaidWorkspace(b.id, db)).toBe('local')
    expect(R.getPartyRaidWorkspace('raid_missing', db)).toBeNull()
  })
})
