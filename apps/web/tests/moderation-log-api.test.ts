/** /api/social/moderation-log through the handler: the guild log, the owner view, snapshot reads. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-modlog-api-')), 'r.db')

let R: typeof import('../src/server/handlers/social/moderation-log/route')
let gid = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const view = async (alias: string) =>
  (await (await R.GET(new Request(`http://x/api?guildId=${gid}&alias=${alias}`))).json()) as {
    canRead: boolean
    log: { kind: string }[] | null
    mine: { kind: string }[]
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/moderation-log/route')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(req({ action: 'create', name: 'Log Club', tag: 'LC', leaderAlias: 'lea' }))
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('moderation log API', () => {
  it('shows the log to a leader and hides it from a plain member', async () => {
    expect((await view('lea')).canRead).toBe(true)
    expect((await view('lea')).log).toEqual([])
    expect((await view('ann')).canRead).toBe(false)
    expect((await view('ann')).log).toBeNull()
  })

  it('writes a row when a moderator reads a reported snapshot', async () => {
    const res = await R.POST(
      req({
        action: 'read_snapshot',
        guildId: gid,
        alias: 'lea',
        targetKind: 'message',
        targetId: 'msg-1',
      }),
    )
    expect(res.status).toBe(200)
    expect((await view('lea')).log!.map((r) => r.kind)).toContain('snapshot_read')
  })

  it('refuses a snapshot read by a plain member', async () => {
    const res = await R.POST(
      req({
        action: 'read_snapshot',
        guildId: gid,
        alias: 'ann',
        targetKind: 'message',
        targetId: 'msg-1',
      }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('not_moderator')
  })

  it('gives the account owner the rows about them, with no actor id', async () => {
    const { appendLog } = await import('@learning-hub/db')
    appendLog(
      {
        id: 'ml_api_1',
        guildId: gid,
        actorId: 'lea',
        actorRole: 'senior_moderator',
        targetKind: 'member',
        targetId: 'ann',
        kind: 'warn',
        reason: 'off topic',
      },
      Date.now(),
    )
    const mine = (await view('ann')).mine
    expect(mine.map((r) => r.kind)).toEqual(['warn'])
    expect(Object.keys(mine[0]!)).not.toContain('actorId')
  })

  it('needs a guild and an alias to read', async () => {
    expect((await R.GET(new Request('http://x/api'))).status).toBe(400)
  })
})
