/** /api/social/limits through the handler: the counters and the moderator lift. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lim-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/limits/route')
let gid = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const view = async (alias: string) =>
  (await (await R.GET(new Request(`http://x/api?alias=${alias}`))).json()) as {
    counters: { action: string; used: number; limit: number; resetsAt: number }[]
    liftedUntil: number | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/limits/route')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Limits Club', tag: 'LM', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('social limits API', () => {
  it('states each action with its limit and the reset time', async () => {
    const out = await view('ann')
    expect(out.counters.map((c) => c.action)).toEqual([
      'question',
      'answer',
      'publish',
      'join_request',
      'report',
    ])
    expect(out.counters.find((c) => c.action === 'answer')!.limit).toBe(40)
    expect(out.counters[0]!.resetsAt).toBeGreaterThan(Date.now())
    expect(out.liftedUntil).toBeNull()
  })

  it('lifts the limits for 24 hours with a reason', async () => {
    const res = await R.POST(
      req({ action: 'lift', guildId: gid, alias: 'lea', target: 'ann', reason: 'posted twice' }),
    )
    expect(res.status).toBe(200)
    const until = ((await res.json()) as { until: number }).until
    expect(until).toBeGreaterThan(Date.now())
    expect((await view('ann')).liftedUntil).toBe(until)
  })

  it('refuses a lift from a plain member and one with no reason', async () => {
    expect(
      (
        await R.POST(
          req({ action: 'lift', guildId: gid, alias: 'ann', target: 'ann', reason: 'me' }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await R.POST(
          req({ action: 'lift', guildId: gid, alias: 'lea', target: 'ann', reason: '   ' }),
        )
      ).status,
    ).toBe(400)
  })

  it('needs an alias', async () => {
    expect((await R.GET(new Request('http://x/api'))).status).toBe(400)
  })
})
