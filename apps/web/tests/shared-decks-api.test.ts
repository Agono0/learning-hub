/** /api/social/shared-decks integration through the handler. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sdeck-api-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/shared-decks/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
let deckId = 0
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)

beforeAll(async () => {
  R = await import('../src/server/handlers/social/shared-decks/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const db = await import('@learning-hub/db')
  const c = await G.POST(
    req({ action: 'create', name: 'Deck Club', tag: 'DC', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
  await G.POST(req({ action: 'join', guildId: gid, alias: 'bob' }))
  deckId = db.findOrCreateDeck({ workspaceId: null }, 'Spanish').id
  db.createBasicCards(deckId, 'Q: one\nA: uno\nQ: two\nA: dos')
})

describe('shared decks API', () => {
  it('shares, lists with counts only, studies once, and refuses a stranger', async () => {
    const s = await R.POST(req({ action: 'share', guildId: gid, deckId, alias: 'ann' }))
    expect(await s.json()).toEqual({ ok: true, skipped: 0 })
    expect(
      (await R.POST(req({ action: 'share', guildId: gid, deckId, alias: 'zed' }))).status,
    ).toBe(403)

    const list = (await (await R.GET(as('bob').get(`guildId=${gid}`))).json()) as {
      decks: { id: string; mine: boolean; membersStudied: number }[]
    }
    expect(list.decks).toHaveLength(1)
    expect(list.decks[0]).toMatchObject({ mine: false, membersStudied: 0 })
    const id = list.decks[0]!.id

    const a = (await (
      await R.POST(req({ action: 'study', shareId: id, alias: 'bob' }))
    ).json()) as { created: boolean }
    const b = (await (
      await R.POST(req({ action: 'study', shareId: id, alias: 'bob' }))
    ).json()) as { created: boolean }
    expect([a.created, b.created]).toEqual([true, false])
    expect((await R.GET(as('ghost').get(`guildId=${gid}`))).status).toBe(404)
  })
  it('lets only the owner push an update and a plain member not remove', async () => {
    const list = (await (await R.GET(as('bob').get(`guildId=${gid}`))).json()) as {
      decks: { id: string }[]
    }
    const id = list.decks[0]!.id
    expect((await R.POST(req({ action: 'update', shareId: id, alias: 'bob' }))).status).toBe(409)
    const u = await R.POST(req({ action: 'update', shareId: id, alias: 'ann' }))
    expect(((await u.json()) as { counts: unknown }).counts).toEqual({
      added: 0,
      changed: 0,
      removed: 0,
    })
    expect((await R.POST(req({ action: 'remove', shareId: id, alias: 'bob' }))).status).toBe(403)
    expect((await R.POST(req({ action: 'remove', shareId: id, alias: 'ann' }))).status).toBe(200)
  })
})
