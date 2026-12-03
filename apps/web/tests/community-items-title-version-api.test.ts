/**
 * A community item's title and version through the route (migration 538, spec SOC-701).
 *
 * Its own database on purpose: the hourly publish counter is shared across the aliases one person
 * acts as, and the other community-items file publishes past ten shares on its own fixtures.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cv-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/community-items/route')
let G: typeof import('../src/server/handlers/social/guilds/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)

beforeAll(async () => {
  R = await import('../src/server/handlers/social/community-items/route')
  G = await import('../src/server/handlers/social/guilds/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const created = await G.POST(
    req({ action: 'create', name: 'Title Club', tag: 'TC', leaderAlias: 'lea' }),
  )
  gid = ((await created.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

const share = (extra: Record<string, unknown> = {}) =>
  req({
    action: 'share',
    guildId: gid,
    alias: 'ann',
    kind: 'deck',
    language: 'en',
    rightsConfirmed: true,
    cards,
    ...extra,
  })

describe('title and version through the route', () => {
  it('accepts a title and a version on share and hands them back on read', async () => {
    const res = await R.POST(share({ title: '  Fractions, first pass ', version: 4 }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      item: { id: string; title: string; version: number }
    }
    expect(body.ok).toBe(true)
    expect(body.item.title).toBe('Fractions, first pass')
    expect(body.item.version).toBe(4)
    const read = (await (
      await R.GET(as('ann').get(`guildId=${gid}&language=en&id=${body.item.id}`))
    ).json()) as { item: { title: string; version: number } }
    expect(read.item.title).toBe('Fractions, first pass')
    expect(read.item.version).toBe(4)
  })

  it('still shares without either, and reads back the stated fallback', async () => {
    const res = await R.POST(share({ kind: 'card_set', language: 'ar' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { item: { title: string; version: number } }
    expect(body.item.title).toBe('card set in ar')
    expect(body.item.version).toBe(1)
  })

  it('refuses a title past the cap', async () => {
    const res = await R.POST(share({ title: 'x'.repeat(121) }))
    expect(res.status).toBeGreaterThanOrEqual(400)
  })
})
