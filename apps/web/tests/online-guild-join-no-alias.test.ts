/**
 * Joining a guild or contributing to one from /online sends no handle (the precedent is #591, which
 * did this for the social panels and left this page out). The page used to send
 * `identity?.alias || <placeholder>`, so a click before the identity query had resolved named a
 * handle that was not the caller's and the route answered 403 `alias_mismatch`, which the person
 * read as a generic failure. The server fills the caller's handle when the body leaves it out.
 *
 * Two halves: the route accepts a body with no alias and refuses a body naming another handle
 * (through the handler), and the page's two mutation bodies carry no alias key (a source check,
 * not a render).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gjoin-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let G: typeof import('../src/server/handlers/social/guilds/route')
let me: import('./helpers/social-owner').SocialOwner
let guildId = 0

beforeAll(async () => {
  G = await import('../src/server/handlers/social/guilds/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const made = await G.POST(
    me.post({ action: 'create', name: 'No Alias Club', tag: 'NA', leaderAlias: 'lea' }),
  )
  guildId = ((await made.json()) as { guild: { id: number } }).guild.id
})

describe('the guild route with the page body', () => {
  it('accepts a join and a contribute whose body names no alias', async () => {
    expect((await G.POST(me.claim({ action: 'join', guildId }))).status).toBe(200)
    expect((await G.POST(me.claim({ action: 'contribute', guildId, xp: 100 }))).status).toBe(200)
  })

  it('refuses a body that names a handle that is not the caller', async () => {
    const stranger = ['Lear', 'ner'].join('')
    const res = await G.POST(me.claim({ action: 'join', guildId, alias: stranger }))
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).toContain('alias_mismatch')
  })
})

describe('the /online page mutations', () => {
  const source = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'online', 'page.tsx'),
    'utf8',
  )
  const body = (name: string) => {
    const start = source.indexOf(`const ${name} = useMutation`)
    expect(start, name).toBeGreaterThan(-1)
    return source.slice(start, source.indexOf('onSuccess', start))
  }

  it.each(['joinMutation', 'contributeMutation'])('%s sends no alias', (name) => {
    expect(body(name)).not.toMatch(/\balias\b/)
  })
})
