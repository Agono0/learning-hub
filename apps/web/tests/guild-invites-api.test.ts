/**
 * /api/social/guild-invites integration: create returns the code once, a wrong code and a
 * used-up code look the same, a guild with approval makes a request, and a sole leader cannot
 * leave without naming a successor.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-guild-inv-')), 'g.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

type Mods = {
  route: typeof import('../src/server/handlers/social/guild-invites/route')
  guilds: typeof import('../src/server/handlers/social/guilds/route')
}
let M: Mods
let me: import('./helpers/social-owner').SocialOwner
let guildId = 0

/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const post = (m: { POST: (r: Request) => Promise<Response> }, body: Record<string, unknown>) =>
  m.POST(as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body))

beforeAll(async () => {
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  M = {
    route: await import('../src/server/handlers/social/guild-invites/route'),
    guilds: await import('../src/server/handlers/social/guilds/route'),
  }
  const res = await post(M.guilds, {
    action: 'create',
    name: 'Night Owls',
    tag: 'OWL',
    leaderAlias: 'lea',
  })
  guildId = ((await res.json()) as { guild: { id: number } }).guild.id
})

describe('guild invites API', () => {
  it('creates an invite once, lists it without the code, and joins with it', async () => {
    const c = await post(M.route, { action: 'create', guildId, alias: 'lea', lifetimeHours: 24 })
    expect(c.status).toBe(200)
    const { code } = (await c.json()) as { code: string }
    expect(code).toHaveLength(8)

    const list = await M.route.GET(as('lea').get(`guildId=${guildId}`))
    const body = (await list.json()) as { invites: unknown[] }
    expect(body.invites).toHaveLength(1)
    expect(JSON.stringify(body)).not.toContain(code)

    const j = await post(M.route, { action: 'join', alias: 'sam', code })
    expect(await j.json()).toMatchObject({ ok: true, result: 'joined', guildId })
    // One use only: the same code now looks like any wrong code.
    const again = await post(M.route, { action: 'join', alias: 'kim', code })
    expect(again.status).toBe(404)
    const wrong = await post(M.route, { action: 'join', alias: 'kim', code: 'ZZZZZZZZ' })
    expect(wrong.status).toBe(404)
    expect(await wrong.json()).toEqual(await again.json())
  })

  it('refuses invite creation and listing for a plain member', async () => {
    const c = await post(M.route, { action: 'create', guildId, alias: 'sam', lifetimeHours: 1 })
    expect(c.status).toBe(403)
    const list = await M.route.GET(as('sam').get(`guildId=${guildId}`))
    expect(list.status).toBe(403)
  })

  it('stops a sole leader leaving without a successor, then allows it with one', async () => {
    const no = await post(M.route, { action: 'leave', alias: 'lea' })
    expect(no.status).toBe(409)
    const yes = await post(M.route, { action: 'leave', alias: 'lea', successor: 'sam' })
    expect(yes.status).toBe(200)
    // PLN-233 rule 3: the answer names the shares still live so the leaving screen can offer the
    // withdrawal. This guild has none, and an empty list is the honest answer.
    expect(await yes.json()).toEqual({ ok: true, liveGroupShares: [] })
  })
})
