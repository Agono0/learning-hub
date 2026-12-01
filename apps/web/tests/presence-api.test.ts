/** /api/social/presence and /api/social/room-codes through the handlers. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pres-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let P: typeof import('../src/server/handlers/social/presence/route')
let C: typeof import('../src/server/handlers/social/room-codes/route')
let gid = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const view = async (who = 'lea') =>
  (await (await P.GET(new Request(`http://x/api?guildId=${gid}&alias=${who}`))).json()) as {
    presence: { count: number; listed: { alias: string }[]; rest: number }
  }

beforeAll(async () => {
  P = await import('../src/server/handlers/social/presence/route')
  C = await import('../src/server/handlers/social/room-codes/route')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Here Club', tag: 'HR', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('presence API', () => {
  it('lists a beat, hides a person from others while they still see the room', async () => {
    await P.POST(req({ action: 'beat', guildId: gid, alias: 'lea' }))
    await P.POST(req({ action: 'beat', guildId: gid, alias: 'ann' }))
    expect((await view('lea')).presence.count).toBe(2)
    await P.POST(req({ action: 'hide', guildId: gid, alias: 'ann', hidden: true }))
    expect((await view('lea')).presence.listed.map((p) => p.alias)).toEqual(['lea'])
    expect((await view('ann')).presence.listed).toHaveLength(2)
  })

  it('drops a person on leave', async () => {
    await P.POST(req({ action: 'leave', guildId: gid, alias: 'ann' }))
    expect((await view('lea')).presence.count).toBe(1)
  })
})

describe('room codes API', () => {
  it('issues a readable code to a moderator only, and joins it typed badly', async () => {
    expect((await C.POST(req({ action: 'issue', guildId: gid, alias: 'ann' }))).status).toBe(403)
    const made = await C.POST(req({ action: 'issue', guildId: gid, alias: 'lea' }))
    const code = ((await made.json()) as { code: string }).code
    expect(code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/)
    const spoken = `${code.slice(0, 3).toLowerCase()} ${code.slice(3)}`
    const joined = await C.POST(req({ action: 'join', alias: 'ann', code: spoken }))
    expect(joined.status).toBe(200)
    expect(((await joined.json()) as { guildId: number }).guildId).toBe(gid)
  })

  it('says only not found for a wrong code and waits after five attempts', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await C.POST(req({ action: 'join', alias: 'kim', code: 'ZZZZZZ' }))
      expect(res.status).toBe(404)
      expect(((await res.json()) as { error: string }).error).toBe('not_found')
    }
    expect((await C.POST(req({ action: 'join', alias: 'kim', code: 'ZZZZZZ' }))).status).toBe(429)
  })
})
