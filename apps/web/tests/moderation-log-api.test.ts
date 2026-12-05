/**
 * /api/social/moderation-log through the handler: both directions refuse without a verified caller.
 *
 * The log is other people's moderation record and the alias in the query is not an identity, so this
 * build refuses the read and the snapshot read alike (see @/server/authority). The append path itself
 * is unchanged and stays tested in packages/db.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-modlog-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/moderation-log/route')
let gid = 0
let me: import('./helpers/social-owner').SocialOwner
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  R = await import('../src/server/handlers/social/moderation-log/route')
  const G = await import('../src/server/handlers/social/guilds/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const c = await G.POST(
    me.post({ action: 'create', name: 'Log Club', tag: 'LC', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
})

describe('the moderation log read', () => {
  it('refuses the guild log even for a leader alias', async () => {
    const res = await R.GET(new Request(`http://x/api?guildId=${gid}&alias=lea`))
    expect(res.status).toBe(401)
    const body = (await res.json()) as { error: string; detail: { code: string; line: string } }
    expect(body.error).toBe('auth_required')
    expect(body.detail.code).toBe('auth_required')
    expect(body.detail.line.length).toBeGreaterThan(0)
  })

  it('refuses the same way for a plain member and for no alias at all', async () => {
    for (const query of [`guildId=${gid}&alias=ann`, '', '?guildId=1&alias=x']) {
      const res = await R.GET(new Request(`http://x/api${query ? `?${query}` : ''}`))
      expect(res.status).toBe(401)
    }
  })
})

describe('the snapshot read', () => {
  it('refuses and writes no row', async () => {
    const db = await import('@learning-hub/db')
    const before = db.getDb().select().from(db.moderationLog).all().length
    const res = await R.POST(
      req({
        action: 'read_snapshot',
        guildId: gid,
        alias: 'lea',
        targetKind: 'message',
        targetId: 'msg-1',
      }),
    )
    expect(res.status).toBe(401)
    expect(((await res.json()) as { error: string }).error).toBe('auth_required')
    expect(db.getDb().select().from(db.moderationLog).all().length).toBe(before)
  })

  it('refuses a member alias the same way, not with a role answer', async () => {
    const res = await R.POST(
      req({
        action: 'read_snapshot',
        guildId: gid,
        alias: 'ann',
        targetKind: 'message',
        targetId: 'msg-1',
      }),
    )
    expect(res.status).toBe(401)
    expect(((await res.json()) as { error: string }).error).toBe('auth_required')
  })
})
