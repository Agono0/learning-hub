/** /api/social/guild-waitlist through the handler: limit, line, offers and the leader rule. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-waitlist-api-')), 'w.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-waitlist/route')
let me: import('./helpers/social-owner').SocialOwner
let db: typeof import('@learning-hub/db')
let gid = 0
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias: string) =>
  (await (await R.GET(as(alias).get(`guildId=${gid}`))).json()) as {
    rows: { alias: string; position: number; offeredAt: number | null }[]
    memberCount: number
    limit: number | null
    mine: { position: number; offered: boolean } | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-waitlist/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  db = await import('@learning-hub/db')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Line Club', tag: 'LC', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
})

describe('guild waitlist', () => {
  it('admits while there is room and puts the rest in line', async () => {
    expect(
      (await R.POST(req({ action: 'limit', guildId: gid, alias: 'lea', limit: 3 }))).status,
    ).toBe(200)
    const a = (await (
      await R.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
    ).json()) as {
      result: string
    }
    const b = (await (
      await R.POST(req({ action: 'join', guildId: gid, alias: 'bob' }))
    ).json()) as {
      result: string
    }
    expect([a.result, b.result]).toEqual(['joined', 'joined'])

    const c = (await (
      await R.POST(req({ action: 'join', guildId: gid, alias: 'cat' }))
    ).json()) as {
      result: string
      position: number
    }
    const d = (await (
      await R.POST(req({ action: 'join', guildId: gid, alias: 'dan' }))
    ).json()) as {
      result: string
      position: number
    }
    expect([c.result, c.position]).toEqual(['waiting', 0])
    expect([d.result, d.position]).toEqual(['waiting', 1])

    const second = (await (
      await R.POST(req({ action: 'join', guildId: gid, alias: 'cat' }))
    ).json()) as { result: string; position: number }
    expect([second.result, second.position]).toEqual(['already_waiting', 0])

    const list = await view('lea')
    expect(list.memberCount).toBe(3)
    expect(list.limit).toBe(3)
    expect(list.rows.map((r) => r.alias)).toEqual(['cat', 'dan'])
    expect(list.mine).toBeNull()
  })

  it('only a leader sets the limit, and raising it admits in order', async () => {
    expect(
      (await R.POST(req({ action: 'limit', guildId: gid, alias: 'ann', limit: 9 }))).status,
    ).toBe(403)
    expect(
      (await R.POST(req({ action: 'limit', guildId: gid, alias: 'lea', limit: 1 }))).status,
    ).toBe(400)
    const raised = (await (
      await R.POST(req({ action: 'limit', guildId: gid, alias: 'lea', limit: 4 }))
    ).json()) as { admitted: string[] }
    expect(raised.admitted).toEqual(['cat'])
    const list = await view('lea')
    expect(list.rows.map((r) => r.alias)).toEqual(['dan'])
    expect(list.memberCount).toBe(4)
  })

  it('offers a freed place to the next person, who takes it', async () => {
    db.leaveGuild('bob')
    const list = await view('dan')
    expect(list.mine).toEqual({ position: 0, offered: true })
    expect(list.rows[0]!.offeredAt).not.toBeNull()

    expect((await R.POST(req({ action: 'accept', guildId: gid, alias: 'dan' }))).status).toBe(200)
    const after = await view('dan')
    expect(after.mine).toBeNull()
    expect(after.memberCount).toBe(4)
    expect(after.rows).toEqual([])
  })

  it('refuses a place that was never offered, and an unknown guild', async () => {
    expect((await R.POST(req({ action: 'accept', guildId: gid, alias: 'zed' }))).status).toBe(409)
    expect((await R.POST(req({ action: 'leave', guildId: gid, alias: 'zed' }))).status).toBe(409)
    expect((await R.POST(req({ action: 'join', guildId: 999_999, alias: 'zed' }))).status).toBe(404)
    expect((await R.GET(as('zed').get('guildId=999999'))).status).toBe(404)
  })

  it('sends people to a request when the guild approves joins', async () => {
    const G = await import('../src/server/handlers/social/guilds/route')
    const c = await G.POST(
      req({ action: 'create', name: 'Ask First', tag: 'AF', leaderAlias: 'kim' }),
    )
    const other = ((await c.json()) as { guild: { id: number } }).guild.id
    // The approval switch lives on the guild row; set it the way the guild handler would.
    const { eq } = await import('drizzle-orm')
    const schema = await import('@learning-hub/db')
    db.getDb()
      .update(schema.guilds)
      .set({ joinApproval: true })
      .where(eq(schema.guilds.id, other))
      .run()
    const res = await R.POST(req({ action: 'join', guildId: other, alias: 'sam' }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('needs_request')
  })
})
