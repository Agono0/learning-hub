/**
 * Link previews on group messages (SOC-1707): a link in a posted message gets its card on the server,
 * the fetched text is filtered before it is stored, a host the rules refuse costs no fetch at all, and
 * a preview can be taken down without touching the message.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gp-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const PAGE = `<html><head><title>A page about fractions</title>
<meta name="description" content="Halves, thirds and quarters, explained." />
</head><body>ignored</body></html>`

const calls: string[] = []

vi.mock('../src/server/social/link-preview', () => ({
  previewOptions: { resolveHost: async () => ['93.184.216.34'] },
  serverPreviewFetcher: async (request: { url: string }) => {
    calls.push(request.url)
    return { status: 200, body: PAGE }
  },
}))

let R: typeof import('../src/server/handlers/social/group-messages/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
const members = ['lea', 'ann']
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) => as(String(body.alias)).post(body)

const post = (body: string, alias = 'lea') =>
  R.POST(req({ action: 'post', guildId: gid, alias, body, members }))

beforeAll(async () => {
  R = await import('../src/server/handlers/social/group-messages/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const created = await G.POST(
    req({ action: 'create', name: 'Link Club', tag: 'LK', leaderAlias: 'lea', alias: 'lea' }),
  )
  gid = ((await created.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('link previews in a group message', () => {
  it('previews a link on the server and returns the card with the message', async () => {
    const res = await post('look at https://example.com/fractions')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      preview: { title: string; host: string; state: string } | null
      message: { id: string }
    }
    expect(body.preview?.title).toBe('A page about fractions')
    expect(body.preview?.state).toBe('ready')
    expect(body.preview?.host).toBe('example.com')
  })

  it('stores no preview for a message with no link, and fetches nothing', async () => {
    const before = calls.length
    const res = await post('no links in this one')
    const body = (await res.json()) as { preview: unknown }
    expect(body.preview).toBeNull()
    expect(calls.length).toBe(before)
  })

  it('returns the stored previews with the room, so a reader costs one query', async () => {
    const res = await R.GET(as('ann').get(`guildId=${gid}`))
    const body = (await res.json()) as {
      messages: { id: string }[]
      previews: Record<string, { title: string }>
    }
    expect(Object.keys(body.previews).length).toBeGreaterThan(0)
    expect(Object.values(body.previews)[0]?.title).toBe('A page about fractions')
  })

  it('takes a preview down and leaves the message in place', async () => {
    const posted = await post('another link https://example.com/again')
    const { message } = (await posted.json()) as { message: { id: string } }
    const removed = await R.POST(
      req({ action: 'remove-preview', guildId: gid, alias: 'lea', messageId: message.id }),
    )
    expect(removed.status).toBe(200)
    const room = (await (await R.GET(as('ann').get(`guildId=${gid}`))).json()) as {
      messages: { id: string; body: string }[]
      previews: Record<string, unknown>
    }
    expect(room.previews[message.id]).toBeUndefined()
    expect(room.messages.some((m) => m.id === message.id)).toBe(true)
  })

  it('refuses a take-down by someone who may not remove a message', async () => {
    const posted = await post('third link https://example.com/third')
    const { message } = (await posted.json()) as { message: { id: string } }
    const refused = await R.POST(
      req({ action: 'remove-preview', guildId: gid, alias: 'ann', messageId: message.id }),
    )
    expect(refused.status).toBe(403)
  })

  it('answers not_found for a message that has no preview', async () => {
    const res = await R.POST(
      req({ action: 'remove-preview', guildId: gid, alias: 'lea', messageId: 'msg_missing' }),
    )
    expect(res.status).toBe(404)
  })
})
