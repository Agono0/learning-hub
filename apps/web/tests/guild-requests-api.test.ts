/** /api/social/guild-requests through the handler: approval switch, request, decide, expiry. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-greq-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-requests/route')
let me: import('./helpers/social-owner').SocialOwner
let db: typeof import('@learning-hub/db')
let gid = 0
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias: string) =>
  (await (await R.GET(as(alias).get(`guildId=${gid}`))).json()) as {
    pending: { id: string; userId: string }[]
    decided: { id: string; state: string }[]
    mine: { id: string; state: string; reason: string | null } | null
    approval: boolean
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-requests/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  db = await import('@learning-hub/db')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(req({ action: 'create', name: 'Ask Club', tag: 'AC', leaderAlias: 'lea' }))
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'off' }))
})

describe('join requests', () => {
  it('only a leader turns approval on', async () => {
    expect(
      (await R.POST(req({ action: 'approval', guildId: gid, alias: 'off', approval: true })))
        .status,
    ).toBe(403)
    expect(
      (await R.POST(req({ action: 'approval', guildId: gid, alias: 'lea', approval: true })))
        .status,
    ).toBe(200)
    expect((await view('lea')).approval).toBe(true)
  })

  it('sends a request, refuses a second one, and shows it to the requester', async () => {
    const first = (await (
      await R.POST(req({ action: 'request', guildId: gid, alias: 'sam' }))
    ).json()) as { request: { id: string; state: string } }
    expect(first.request.state).toBe('pending')
    const again = await R.POST(req({ action: 'request', guildId: gid, alias: 'sam' }))
    expect(again.status).toBe(409)
    expect(((await again.json()) as { error: string }).error).toBe('already_pending')

    const mine = await view('sam')
    expect(mine.mine?.state).toBe('pending')
    expect(mine.pending).toEqual([])
    expect((await view('lea')).pending.map((p) => p.userId)).toEqual(['sam'])
  })

  it('lets a leader approve, and the person becomes a member', async () => {
    const id = (await view('lea')).pending[0]!.id
    expect(
      (await R.POST(req({ action: 'decide', requestId: id, alias: 'sam', decision: 'approved' })))
        .status,
    ).toBe(403)
    expect(
      (await R.POST(req({ action: 'decide', requestId: id, alias: 'lea', decision: 'approved' })))
        .status,
    ).toBe(200)
    expect((await view('sam')).mine?.state).toBe('approved')
    expect(db.getMyGuildMembership('sam')?.guildId).toBe(gid)
    expect(
      (await R.POST(req({ action: 'decide', requestId: id, alias: 'lea', decision: 'declined' })))
        .status,
    ).toBe(409)
  })

  it('declines with a reason the requester sees, and refuses a plain member deciding', async () => {
    await R.POST(req({ action: 'request', guildId: gid, alias: 'kim' }))
    const id = (await view('lea')).pending[0]!.id
    expect(
      (await R.POST(req({ action: 'decide', requestId: id, alias: 'off', decision: 'declined' })))
        .status,
    ).toBe(403)
    await R.POST(
      req({
        action: 'decide',
        requestId: id,
        alias: 'lea',
        decision: 'declined',
        reason: 'Full for now',
      }),
    )
    const mine = await view('kim')
    expect(mine.mine).toMatchObject({ state: 'declined', reason: 'Full for now' })
    expect(mine.mine?.id).toBe(id)
  })

  it('reads an old pending request as expired and lets the person ask again', async () => {
    await R.POST(req({ action: 'request', guildId: gid, alias: 'tom' }))
    const { eq } = await import('drizzle-orm')
    const schema = await import('@learning-hub/db')
    const row = db
      .getDb()
      .select()
      .from(schema.guildJoinRequests)
      .all()
      .find((r) => r.alias === 'tom')!
    db.getDb()
      .update(schema.guildJoinRequests)
      .set({ requestedAt: Date.now() - 15 * 86_400_000 })
      .where(eq(schema.guildJoinRequests.id, row.id))
      .run()
    const mine = await view('tom')
    expect(mine.mine?.state).toBe('expired')
    expect(mine.pending).toEqual([])
    expect((await R.POST(req({ action: 'request', guildId: gid, alias: 'tom' }))).status).toBe(200)
  })

  it('puts someone straight in when approval is off', async () => {
    const G = await import('../src/server/handlers/social/guilds/route')
    const c = await G.POST(
      req({ action: 'create', name: 'Open Club', tag: 'OC', leaderAlias: 'ivy' }),
    )
    const open = ((await c.json()) as { guild: { id: number } }).guild.id
    const res = (await (
      await R.POST(req({ action: 'request', guildId: open, alias: 'zed' }))
    ).json()) as { request: unknown }
    expect(res.request).toBeNull()
    expect(db.getMyGuildMembership('zed')?.guildId).toBe(open)
    expect((await R.GET(as('ivy').get(`guildId=${open}`))).status).toBe(200)
    expect((await R.GET(as('ivy').get('guildId=999999'))).status).toBe(404)
  })
})
