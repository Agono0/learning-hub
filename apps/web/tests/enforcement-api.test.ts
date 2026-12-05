/** /api/social/enforcement through the handler: apply, appeal, decide, lift. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-enf-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/enforcement/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
const HOUR = 3_600_000
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias: string) =>
  (await (await R.GET(as(alias).get(`guildId=${gid}`))).json()) as {
    mine: { id: string; kind: string; appealState: string; state: string }[]
    canWrite: boolean
    appeals: { id: string }[] | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/enforcement/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Enforce Club', tag: 'EC', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
  await G.POST(req({ action: 'join', guildId: gid, alias: 'sam' }))
  // sam is an officer, so the appeal can be decided by someone other than the actor.
  const { getDb, guildMembers } = await import('@learning-hub/db')
  const { and, eq } = await import('drizzle-orm')
  getDb()
    .update(guildMembers)
    .set({ role: 'officer' })
    .where(and(eq(guildMembers.guildId, gid), eq(guildMembers.alias, 'sam')))
    .run()
})

describe('enforcement API', () => {
  it('applies a mute with its expiry and shows the account blocked from writing only on a suspend', async () => {
    const mute = await R.POST(
      req({
        action: 'apply',
        guildId: gid,
        alias: 'lea',
        target: 'ann',
        kind: 'mute',
        reason: 'spamming',
        expiresAt: Date.now() + 6 * HOUR,
      }),
    )
    expect(mute.status).toBe(200)
    expect((await view('ann')).canWrite).toBe(true)
    const suspend = await R.POST(
      req({
        action: 'apply',
        guildId: gid,
        alias: 'lea',
        target: 'ann',
        kind: 'suspend',
        reason: 'repeat',
        expiresAt: Date.now() + 24 * HOUR,
      }),
    )
    expect(suspend.status).toBe(200)
    expect((await view('ann')).canWrite).toBe(false)
  })

  it('refuses a mute with no end time and an action by a plain member', async () => {
    expect(
      (
        await R.POST(
          req({
            action: 'apply',
            guildId: gid,
            alias: 'lea',
            target: 'ann',
            kind: 'mute',
            reason: 'x',
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await R.POST(
          req({
            action: 'apply',
            guildId: gid,
            alias: 'ann',
            target: 'sam',
            kind: 'warn',
            reason: 'x',
          }),
        )
      ).status,
    ).toBe(403)
  })

  it('takes one appeal and refuses a self review', async () => {
    const id = (await view('ann')).mine.find((a) => a.kind === 'suspend')!.id
    expect(
      (
        await R.POST(
          req({ action: 'appeal', guildId: gid, alias: 'ann', actionId: id, body: 'please look' }),
        )
      ).status,
    ).toBe(200)
    expect((await view('ann')).mine.find((a) => a.id === id)!.appealState).toBe('open')
    expect((await view('lea')).appeals!.map((a) => a.id)).toEqual([id])
    expect(
      (
        await R.POST(
          req({ action: 'decide', guildId: gid, alias: 'lea', actionId: id, decision: 'upheld' }),
        )
      ).status,
    ).toBe(403)
  })

  it('decides the appeal as another moderator and lifts the action', async () => {
    const id = (await view('ann')).mine.find((a) => a.kind === 'suspend')!.id
    const decided = await R.POST(
      req({ action: 'decide', guildId: gid, alias: 'sam', actionId: id, decision: 'overturned' }),
    )
    expect(decided.status).toBe(200)
    const lifted = await R.POST(req({ action: 'lift', guildId: gid, alias: 'sam', actionId: id }))
    expect(lifted.status).toBe(200)
    expect((await view('ann')).canWrite).toBe(true)
  })

  it('refuses to lift a removal', async () => {
    await R.POST(
      req({
        action: 'apply',
        guildId: gid,
        alias: 'lea',
        target: 'sam',
        kind: 'remove_content',
        reason: 'doxxing',
      }),
    )
    const id = (await view('sam')).mine[0]!.id
    expect(
      (await R.POST(req({ action: 'lift', guildId: gid, alias: 'lea', actionId: id }))).status,
    ).toBe(409)
  })
})
