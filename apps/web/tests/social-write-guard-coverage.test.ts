/** Every social write meets the suspension gate, and the join and publish counters apply. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-guard-cov-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let Invites: typeof import('../src/server/handlers/social/guild-invites/route')
let Waitlist: typeof import('../src/server/handlers/social/guild-waitlist/route')
let Roles: typeof import('../src/server/handlers/social/guild-roles/route')
let Decks: typeof import('../src/server/handlers/social/shared-decks/route')
let E: typeof import('../src/server/handlers/social/enforcement/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
const HOUR = 3_600_000
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)

beforeAll(async () => {
  Invites = await import('../src/server/handlers/social/guild-invites/route')
  Waitlist = await import('../src/server/handlers/social/guild-waitlist/route')
  Roles = await import('../src/server/handlers/social/guild-roles/route')
  Decks = await import('../src/server/handlers/social/shared-decks/route')
  E = await import('../src/server/handlers/social/enforcement/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Cover Club', tag: 'CV', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
  await G.POST(req({ action: 'join', guildId: gid, alias: 'bob' }))
})

const suspend = (target: string) =>
  E.POST(
    req({
      action: 'apply',
      guildId: gid,
      alias: 'lea',
      target,
      kind: 'suspend',
      reason: 'repeat spam',
      expiresAt: Date.now() + 24 * HOUR,
    }),
  )

describe('a suspension blocks every social write', () => {
  it('refuses an invite, a waitlist join, a role change and a deck share from a suspended member', async () => {
    await suspend('bob')
    const invite = await Invites.POST(
      req({ action: 'create', guildId: gid, alias: 'bob', lifetimeHours: 24, maxUses: 1 }),
    )
    expect(invite.status).toBe(403)
    expect(((await invite.json()) as { error: string }).error).toBe('suspended')
    const join = await Waitlist.POST(req({ action: 'join', guildId: gid, alias: 'bob' }))
    expect(join.status).toBe(403)
    const role = await Roles.POST(
      req({ action: 'promote', guildId: gid, alias: 'bob', target: 'ann', to: 'officer' }),
    )
    expect(role.status).toBe(403)
    const share = await Decks.POST(req({ action: 'share', guildId: gid, alias: 'bob', deckId: 1 }))
    expect(share.status).toBe(403)
  })
})

describe('the counters apply to the writes they cover', () => {
  it('refuses an invite past the join request limit, naming the limit and the reset', async () => {
    const create = () =>
      Invites.POST(
        req({ action: 'create', guildId: gid, alias: 'ann', lifetimeHours: 24, maxUses: 1 }),
      )
    for (let i = 0; i < 20; i++) await create()
    const over = await create()
    expect(over.status).toBe(429)
    const body = (await over.json()) as {
      error: string
      detail: { limit?: number; resetsAt?: number }
    }
    expect(body.error).toBe('limit_hit')
    expect(body.detail.limit).toBe(20)
    expect(typeof body.detail.resetsAt).toBe('number')
  })
})
