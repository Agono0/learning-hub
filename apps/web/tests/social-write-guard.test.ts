/** The two gates on every social write: a suspension blocks writing, a limit refuses with a reset. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-guard-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-reports/route')
let E: typeof import('../src/server/handlers/social/enforcement/route')
let gid = 0
const HOUR = 3_600_000
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const file = (alias: string, itemKey: string) =>
  R.POST(
    req({
      action: 'file',
      guildId: gid,
      alias,
      itemKey,
      reason: 'spam',
      currentText: 'buy now',
    }),
  )

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-reports/route')
  E = await import('../src/server/handlers/social/enforcement/route')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Guard Club', tag: 'GD', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
  await G.POST(req({ action: 'join', guildId: gid, alias: 'bob' }))
})

describe('a suspension blocks writing', () => {
  it('refuses a report from a suspended member and still lets them read', async () => {
    await E.POST(
      req({
        action: 'apply',
        guildId: gid,
        alias: 'lea',
        target: 'ann',
        kind: 'suspend',
        reason: 'repeat spam',
        expiresAt: Date.now() + 24 * HOUR,
      }),
    )
    const refused = await file('ann', 'm-suspended')
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { error: string }).error).toBe('suspended')
    const read = await R.GET(new Request(`http://x/api?guildId=${gid}&alias=ann`))
    expect(read.status).toBe(200)
    expect((await file('bob', 'm-bob')).status).toBe(200)
  })

  it('lets the member write again once the suspension is lifted', async () => {
    const view = (await (
      await E.GET(new Request(`http://x/api?guildId=${gid}&alias=ann`))
    ).json()) as { mine: { id: string; kind: string }[] }
    const id = view.mine.find((a) => a.kind === 'suspend')!.id
    await E.POST(req({ action: 'lift', guildId: gid, alias: 'lea', actionId: id }))
    expect((await file('ann', 'm-after-lift')).status).toBe(200)
  })
})

describe('the hourly limit refuses with the reset time', () => {
  it('takes ten reports an hour and refuses the eleventh with the limit and the reset', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await file('sam', `m-${i}`)).status).toBe(200)
    }
    const refused = await file('sam', 'm-eleven')
    expect(refused.status).toBe(429)
    const body = (await refused.json()) as {
      error: string
      detail: { limit: number; windowMs: number; resetsAt: number }
    }
    expect(body.error).toBe('limit_hit')
    expect(body.detail.limit).toBe(10)
    expect(body.detail.windowMs).toBe(HOUR)
    expect(body.detail.resetsAt).toBeGreaterThan(Date.now())
  })

  it('never limits reading', async () => {
    const read = await R.GET(new Request(`http://x/api?guildId=${gid}&alias=sam`))
    expect(read.status).toBe(200)
  })
})
