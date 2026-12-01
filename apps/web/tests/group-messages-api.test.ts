/** /api/social/group-messages through the handler: post, mentions, thread, unread. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gm-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/group-messages/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
const members = ['lea', 'ann', 'sam']
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (who = 'ann', thread?: string) =>
  (await (
    await R.GET(as(who).get(`guildId=${gid}${thread ? `&threadId=${thread}` : ''}`))
  ).json()) as {
    messages: { id: string; body: string; parentId: string | null }[]
    thread: { count: number; replies: { body: string }[] } | null
    unread: { exact: number; display: string } | null
    mentions: { messageId: string }[]
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/group-messages/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Room Club', tag: 'RM', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('group messages API', () => {
  it('posts a message, notifies each mentioned member once and leaves a stranger plain', async () => {
    const res = await R.POST(
      req({
        action: 'post',
        guildId: gid,
        alias: 'lea',
        body: '@ann @ann @ghost hi',
        members,
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { notify: string[]; plain: string[]; notifications: number }
    expect(body.notify).toEqual(['ann'])
    expect(body.plain).toEqual(['ghost'])
    expect(body.notifications).toBe(1)
    expect((await view('ann')).mentions).toHaveLength(1)
  })

  it('attaches a reply to a reply to the same parent', async () => {
    const root = (await view()).messages[0]!.id
    const first = await R.POST(
      req({ action: 'post', guildId: gid, alias: 'ann', body: 'first', parentId: root, members }),
    )
    const firstId = ((await first.json()) as { message: { id: string } }).message.id
    const nested = await R.POST(
      req({
        action: 'post',
        guildId: gid,
        alias: 'sam',
        body: 'nested',
        parentId: firstId,
        members,
      }),
    )
    expect(((await nested.json()) as { message: { parentId: string } }).message.parentId).toBe(root)
    const thread = (await view('ann', root)).thread!
    expect(thread.count).toBe(2)
    expect(thread.replies.map((r) => r.body)).toEqual(['first', 'nested'])
  })

  it('counts unread from the stored position and marks read', async () => {
    const before = (await view('sam')).unread!
    expect(before.exact).toBe(3)
    expect((await R.POST(req({ action: 'read', guildId: gid, alias: 'sam' }))).status).toBe(200)
    expect((await view('sam')).unread!.exact).toBe(0)
    expect((await view('ann')).unread!.exact).toBeGreaterThan(0)
  })

  it('refuses an empty body and one past the limit', async () => {
    expect(
      (await R.POST(req({ action: 'post', guildId: gid, alias: 'ann', body: ' ', members })))
        .status,
    ).toBe(400)
    expect(
      (
        await R.POST(
          req({ action: 'post', guildId: gid, alias: 'ann', body: 'x'.repeat(501), members }),
        )
      ).status,
    ).toBe(400)
  })
})
