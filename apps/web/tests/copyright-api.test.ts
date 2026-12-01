/** /api/social/copyright through the handler: publish, report, takedown, restore, respond. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-copy-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/copyright/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
let reportId = ''
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (itemId: string) =>
  (await (await R.GET(as('lea').get(`guildId=${gid}&itemId=${itemId}`))).json()) as {
    item: { state: string | null; downloadable: boolean; licence: string | null }
    queue: { id: string }[] | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/copyright/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Copy Club', tag: 'CP', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('copyright API', () => {
  it('refuses publishing without the rights checkbox, and records the licence with it', async () => {
    expect(
      (await R.POST(req({ action: 'publish', itemId: 'i1', alias: 'ann', rightsConfirmed: false })))
        .status,
    ).toBe(400)
    expect(
      (
        await R.POST(
          req({
            action: 'publish',
            itemId: 'i1',
            alias: 'ann',
            rightsConfirmed: true,
            licence: 'CC BY 4.0',
          }),
        )
      ).status,
    ).toBe(200)
    expect((await view('i1')).item.licence).toBe('CC BY 4.0')
  })

  it('files a copyright report that waits for a person', async () => {
    const res = await R.POST(
      req({
        action: 'report',
        itemId: 'i1',
        guildId: gid,
        alias: 'sam',
        originalWork: 'Chapter 4',
        relationship: 'the author',
      }),
    )
    expect(res.status).toBe(200)
    reportId = ((await res.json()) as { report: { id: string } }).report.id
    expect((await view('i1')).queue!.length).toBe(1)
    expect((await view('i1')).item.downloadable).toBe(true)
  })

  it('hides the item on a takedown and shows it again on a restore', async () => {
    const id = reportId
    expect((await R.POST(req({ action: 'takedown', reportId: id, alias: 'lea' }))).status).toBe(200)
    expect((await view('i1')).item).toMatchObject({ state: 'taken_down', downloadable: false })
    expect((await R.POST(req({ action: 'restore', reportId: id, alias: 'lea' }))).status).toBe(200)
    expect((await view('i1')).item.downloadable).toBe(true)
  })

  it('lets the author respond once and refuses anyone else', async () => {
    const id = reportId
    await R.POST(req({ action: 'takedown', reportId: id, alias: 'lea' }))
    expect(
      (await R.POST(req({ action: 'respond', reportId: id, alias: 'sam', body: 'x' }))).status,
    ).toBe(403)
    expect(
      (await R.POST(req({ action: 'respond', reportId: id, alias: 'ann', body: 'mine' }))).status,
    ).toBe(200)
    expect(
      (await R.POST(req({ action: 'respond', reportId: id, alias: 'ann', body: 'again' }))).status,
    ).toBe(409)
  })
})
