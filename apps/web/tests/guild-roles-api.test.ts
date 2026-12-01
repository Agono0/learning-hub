/** /api/social/guild-roles integration through the handler. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-roles-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-roles/route')
let G: typeof import('../src/server/handlers/social/guilds/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0

/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-roles/route')
  G = await import('../src/server/handlers/social/guilds/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const c = await G.POST(
    req({ action: 'create', name: 'Roles Club', tag: 'RC', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'off' }))
  await G.POST(req({ action: 'join', guildId: gid, alias: 'mem' }))
})

describe('guild roles API', () => {
  it('lets the leader promote, announces once, and refuses a member', async () => {
    const no = await R.POST(
      req({ action: 'promote', guildId: gid, alias: 'mem', target: 'off', to: 'officer' }),
    )
    expect(no.status).toBe(403)
    const ok = await R.POST(
      req({ action: 'promote', guildId: gid, alias: 'lea', target: 'off', to: 'officer' }),
    )
    expect(await ok.json()).toEqual({ ok: true, announce: 'off is now officer.' })
  })
  it('refuses demoting the only leader and does not announce a demotion', async () => {
    const last = await R.POST(req({ action: 'demote', guildId: gid, alias: 'lea', target: 'lea' }))
    expect(last.status).toBe(409)
    expect(((await last.json()) as { error: string }).error).toBe('last_leader')
    const d = await R.POST(req({ action: 'demote', guildId: gid, alias: 'lea', target: 'off' }))
    expect(await d.json()).toEqual({ ok: true, announce: null })
  })
  it('mutes with a fixed period and shows standing, allowed actions and the log to staff', async () => {
    await R.POST(
      req({ action: 'promote', guildId: gid, alias: 'lea', target: 'off', to: 'officer' }),
    )
    expect(
      (
        await R.POST(
          req({ action: 'mute', guildId: gid, alias: 'off', target: 'mem', period: 'forever' }),
        )
      ).status,
    ).toBe(409)
    expect(
      (
        await R.POST(
          req({ action: 'mute', guildId: gid, alias: 'off', target: 'mem', period: '1h' }),
        )
      ).status,
    ).toBe(200)
    const mem = (await (await R.GET(as('mem').get(`guildId=${gid}`))).json()) as {
      me: { mutedUntil: number | null }
      allowed: string[]
      log: unknown
    }
    expect(mem.me.mutedUntil).not.toBeNull()
    expect(mem.allowed.sort()).toEqual(['invite', 'leave', 'post'])
    expect(mem.log).toBeNull()
    const lea = (await (await R.GET(as('lea').get(`guildId=${gid}`))).json()) as { log: unknown[] }
    expect(lea.log.length).toBeGreaterThan(2)
    expect((await R.GET(as('ghost').get(`guildId=${gid}`))).status).toBe(404)
  })
})
