/** /api/social/guild-reports through the handler: file, queue, resolve. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grep-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/guild-reports/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias: string) =>
  (await (await R.GET(as(alias).get(`guildId=${gid}`))).json()) as {
    queue: { id: string; reason: string; snapshot: string }[] | null
    mine: { id: string; resolution: string | null } | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/guild-reports/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Report Club', tag: 'RP', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('guild reports API', () => {
  it('files a report with the text as it was, and refuses a second one for the same item', async () => {
    const first = await R.POST(
      req({
        action: 'file',
        guildId: gid,
        alias: 'ann',
        itemKey: 'm1',
        reason: 'spam',
        currentText: 'buy now',
      }),
    )
    expect(first.status).toBe(200)
    const again = await R.POST(
      req({
        action: 'file',
        guildId: gid,
        alias: 'ann',
        itemKey: 'm1',
        reason: 'spam',
        currentText: 'changed',
      }),
    )
    expect(again.status).toBe(409)
    expect(((await again.json()) as { error: string }).error).toBe('already_reported')
    expect((await view('ann')).mine?.resolution).toBeNull()
  })

  it('shows the queue only to staff, severe reasons first', async () => {
    await R.POST(
      req({
        action: 'file',
        guildId: gid,
        alias: 'lea',
        itemKey: 'm2',
        reason: 'minor_safety',
        currentText: 'meet me alone',
      }),
    )
    const staff = await view('lea')
    expect(staff.queue!.map((r) => r.reason)).toEqual(['minor_safety', 'spam'])
    expect((await view('ann')).queue).toBeNull()
  })

  it('needs a reason to action and closes the report', async () => {
    const id = (await view('lea')).queue!.find((r) => r.reason === 'spam')!.id
    expect(
      (await R.POST(req({ action: 'resolve', alias: 'lea', reportId: id, resolution: 'actioned' })))
        .status,
    ).toBe(400)
    expect(
      (
        await R.POST(
          req({ action: 'resolve', alias: 'ann', reportId: id, resolution: 'no_action' }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await R.POST(
          req({
            action: 'resolve',
            alias: 'lea',
            reportId: id,
            resolution: 'actioned',
            note: 'rude',
          }),
        )
      ).status,
    ).toBe(200)
    expect((await view('ann')).mine?.resolution).toBe('actioned')
    expect((await view('lea')).queue!.map((r) => r.reason)).toEqual(['minor_safety'])
  })

  it('reads gone content as unactionable', async () => {
    const id = (await view('lea')).queue![0]!.id
    const res = (await (
      await R.POST(
        req({
          action: 'resolve',
          alias: 'lea',
          reportId: id,
          resolution: 'actioned',
          note: 'gone',
          contentExists: false,
        }),
      )
    ).json()) as { resolution: string }
    expect(res.resolution).toBe('unactionable')
  })

  it('refuses an unknown reason and an unknown guild', async () => {
    expect(
      (
        await R.POST(
          req({
            action: 'file',
            guildId: gid,
            alias: 'ann',
            itemKey: 'm3',
            reason: 'made_up',
            currentText: 'x',
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await R.POST(
          req({
            action: 'file',
            guildId: 999_999,
            alias: 'ann',
            itemKey: 'm4',
            reason: 'spam',
            currentText: 'x',
          }),
        )
      ).status,
    ).toBe(404)
  })
})
