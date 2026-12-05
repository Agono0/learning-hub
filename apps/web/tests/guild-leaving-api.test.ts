/** /api/social/guild-leaving through the handler: hand over, confirm, close, refuse. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-glapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-leaving/route')
let me: import('./helpers/social-owner').SocialOwner
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const state = async (gid: number) =>
  (await (await R.GET(new Request(`http://x/api?guildId=${gid}`))).json()) as {
    state: { closed: boolean; candidates: string[]; canPost: boolean; confirmation: string }
    closure: { memberCount: number } | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-leaving/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
})

describe('handing over', () => {
  it('refuses leaving with nobody to hand to, then hands over to a member', async () => {
    const G = await import('../src/server/handlers/social/guilds/route')
    const c = await G.POST(
      req({ action: 'create', name: 'Hand Club', tag: 'HD', leaderAlias: 'lea' }),
    )
    const gid = ((await c.json()) as { guild: { id: number } }).guild.id
    expect(
      (await R.POST(req({ action: 'leave', guildId: gid, alias: 'lea', successor: 'ann' }))).status,
    ).toBe(409)
    await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
    expect((await state(gid)).state.candidates).toEqual(['ann'])
    const handed = await R.POST(
      req({ action: 'leave', guildId: gid, alias: 'lea', successor: 'ann' }),
    )
    expect(handed.status).toBe(200)
    expect(((await handed.json()) as { closed: boolean }).closed).toBe(false)
  })
})

describe('closing', () => {
  it('needs the confirmation, then closes and reports the closure', async () => {
    const G = await import('../src/server/handlers/social/guilds/route')
    const c = await G.POST(
      req({ action: 'create', name: 'Shut Club', tag: 'SH', leaderAlias: 'lea' }),
    )
    const gid = ((await c.json()) as { guild: { id: number } }).guild.id
    await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
    expect(
      (await R.POST(req({ action: 'close', guildId: gid, alias: 'lea', confirmed: false }))).status,
    ).toBe(400)
    const closed = await R.POST(
      req({ action: 'close', guildId: gid, alias: 'lea', confirmed: true }),
    )
    expect(closed.status).toBe(200)
    const body = (await closed.json()) as { notice: string; closure: { memberCount: number } }
    expect(body.notice).toContain('Shut Club')
    expect(body.closure.memberCount).toBe(2)
    const after = await state(gid)
    expect(after.state.closed).toBe(true)
    expect(after.state.canPost).toBe(false)
    expect(
      (await R.POST(req({ action: 'close', guildId: gid, alias: 'lea', confirmed: true }))).status,
    ).toBe(409)
  })
})
