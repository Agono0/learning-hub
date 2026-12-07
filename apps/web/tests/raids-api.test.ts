/**
 * The raid handlers: the limit is the one constant, the member is the caller and never the body, a full
 * raid says why, and neither the raid nor its result carries a member list.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-raidapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let create: typeof import('../src/server/handlers/raids/route')
let read: typeof import('../src/server/handlers/raids/[id]/route')
let joinRoute: typeof import('../src/server/handlers/raids/[id]/join/route')
let endRoute: typeof import('../src/server/handlers/raids/[id]/end/route')
let resultRoute: typeof import('../src/server/handlers/raids/[id]/result/route')
let LIMIT: number

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const post = (url: string, body?: unknown) =>
  new Request(`http://x${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function openRaid(target = 100): Promise<string> {
  const res = await create.POST(post('/api/raids', { target }))
  expect(res.status).toBe(201)
  const body = (await res.json()) as { id: string; limit: number }
  expect(body.limit).toBe(LIMIT)
  return body.id
}

beforeAll(async () => {
  create = await import('../src/server/handlers/raids/route')
  read = await import('../src/server/handlers/raids/[id]/route')
  joinRoute = await import('../src/server/handlers/raids/[id]/join/route')
  endRoute = await import('../src/server/handlers/raids/[id]/end/route')
  resultRoute = await import('../src/server/handlers/raids/[id]/result/route')
  LIMIT = (await import('@learning-hub/core/community')).PARTY_RAID_MEMBER_LIMIT
  const { getDb, partyRaids, eventResults } = await import('@learning-hub/db')
  const db = getDb()
  db.delete(eventResults).run()
  db.delete(partyRaids).run()
})

describe('POST /api/raids', () => {
  it('states the limit the join will enforce', async () => {
    const id = await openRaid()
    const body = (await (await read.GET(new Request('http://x/api/raids/x'), ctx(id))).json()) as {
      limit: number
      joined: number
      open: boolean
    }
    expect(body.limit).toBe(LIMIT)
    expect(body.joined).toBe(0)
    expect(body.open).toBe(true)
  })

  it('refuses a target that is not a positive number', async () => {
    const res = await create.POST(post('/api/raids', { target: 0 }))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})

describe('GET /api/raids/:id says whether the caller is in the party', () => {
  const youJoined = async (id: string) =>
    ((await (await read.GET(new Request('http://x/api/raids/x'), ctx(id))).json()) as {
      youJoined: boolean
    }).youJoined

  it('is false for a caller who never joined, even when other people have', async () => {
    const id = await openRaid()
    const { joinPartyRaid, getDb } = await import('@learning-hub/db')
    joinPartyRaid(id, { id: 'someone-else', alias: 'S' }, getDb())
    expect(await youJoined(id)).toBe(false)
  })

  it('is true once the caller joined and false again after they leave', async () => {
    const id = await openRaid()
    expect((await joinRoute.POST(post(`/api/raids/${id}/join`), ctx(id))).status).toBe(200)
    expect(await youJoined(id)).toBe(true)
    const leave = await import('../src/server/handlers/raids/[id]/leave/route')
    expect((await leave.POST(post(`/api/raids/${id}/leave`), ctx(id))).status).toBe(200)
    expect(await youJoined(id)).toBe(false)
  })
})

describe('POST /api/raids/:id/join', () => {
  it('joins the caller, not the id in the body', async () => {
    const id = await openRaid()
    const res = await joinRoute.POST(post(`/api/raids/${id}/join`, { id: 'someone-else' }), ctx(id))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { joined: number }
    expect(body.joined).toBe(1)
    const raid = (await (await read.GET(new Request('http://x/api/raids/x'), ctx(id))).json()) as {
      joined: number
      members?: unknown
    }
    expect(raid.joined).toBe(1)
    expect(raid.members).toBeUndefined()
  })

  it('refuses a second join by the same caller and says already joined', async () => {
    const id = await openRaid()
    expect((await joinRoute.POST(post(`/api/raids/${id}/join`), ctx(id))).status).toBe(200)
    const again = await joinRoute.POST(post(`/api/raids/${id}/join`), ctx(id))
    expect(again.status).toBe(409)
    expect(((await again.json()) as { error: string }).error).toBe('already_joined')
  })

  it('refuses a full raid with the limit named', async () => {
    const id = await openRaid()
    // Fill the party through the rules themselves, then ask once more as the owner.
    const { joinPartyRaid, getDb } = await import('@learning-hub/db')
    const db = getDb()
    for (let n = 1; n <= LIMIT; n += 1) joinPartyRaid(id, { id: `filler${n}`, alias: `F${n}` }, db)
    const over = await joinRoute.POST(post(`/api/raids/${id}/join`), ctx(id))
    expect(over.status).toBe(409)
    expect(await over.json()).toEqual({ error: 'raid_full', limit: LIMIT, joined: LIMIT })
  })

  it('answers 404 for a raid nobody opened', async () => {
    const res = await joinRoute.POST(post('/api/raids/raid_missing/join'), ctx('raid_missing'))
    expect(res.status).toBe(404)
  })
})

describe('GET /api/raids/:id/result', () => {
  it('says not_ended before the raid ends', async () => {
    const id = await openRaid()
    const res = await resultRoute.GET(new Request('http://x/api/raids/x/result'), ctx(id))
    expect(res.status).toBe(404)
    expect(((await res.json()) as { error: string }).error).toBe('not_ended')
  })

  it('carries a member count and no member list once ended', async () => {
    const id = await openRaid(10)
    await joinRoute.POST(post(`/api/raids/${id}/join`), ctx(id))
    const ended = await endRoute.POST(post(`/api/raids/${id}/end`), ctx(id))
    expect(ended.status).toBe(200)
    const res = await resultRoute.GET(new Request('http://x/api/raids/x/result'), ctx(id))
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body.membersJoined).toBe(1)
    expect(body.members).toBeUndefined()
    expect(body.bonusScope).toBe('guild_score')
    expect(Object.keys(body).sort()).toEqual(
      [
        'bonusPercent',
        'bonusScope',
        'computedAt',
        'goal',
        'id',
        'membersJoined',
        'met',
        'total',
      ].sort(),
    )
  })
})

describe('raid workspace scope', () => {
  it('answers 404 for a raid id that does not exist, on read and on result', async () => {
    const r1 = await read.GET(new Request('http://x/api/raids/x'), ctx('raid_nope'))
    expect(r1.status).toBe(404)
    const r2 = await resultRoute.GET(new Request('http://x/api/raids/x/result'), ctx('raid_nope'))
    expect(r2.status).toBe(404)
  })

  it('opens a raid in the caller workspace and the owner still reads it', async () => {
    const id = await openRaid()
    const { getPartyRaidWorkspace } = await import('@learning-hub/db')
    expect(getPartyRaidWorkspace(id)).toBe('local')
    const res = await read.GET(new Request('http://x/api/raids/x'), ctx(id))
    expect(res.status).toBe(200)
  })
})
