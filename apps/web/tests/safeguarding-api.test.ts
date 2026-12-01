/** /api/social/safeguarding through the handler: checks, matching gate, reports, links. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-safe-api-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/safeguarding/route')
let me: import('./helpers/social-owner').SocialOwner
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias: string) =>
  (await (await R.GET(as(alias).get())).json()) as {
    checks: Record<string, { completedAt: number; expiresAt: number | null }>
    canMatchMinors: boolean
    links: { id: string }[]
    filed: { sessionId: string; resolution: string | null }[]
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/safeguarding/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
})

describe('safeguarding API', () => {
  it('starts the caller with nothing done, with or without an alias', async () => {
    const plain = await R.GET(as('tutor').get())
    expect(plain.status).toBe(200)
    expect((await R.GET(new Request('http://x/api'))).status).toBe(200)
    const v = await view('tutor')
    expect(v.checks).toEqual({})
    expect(v.canMatchMinors).toBe(false)
    expect(v.links).toEqual([])
  })

  it('opens the minor gate only when every check is done', async () => {
    await R.POST(req({ action: 'check', alias: 'tutor', check: 'account_standing' }))
    expect((await view('tutor')).canMatchMinors).toBe(false)
    await R.POST(req({ action: 'check', alias: 'tutor', check: 'identity_confirmation' }))
    expect((await view('tutor')).canMatchMinors).toBe(false)
    await R.POST(req({ action: 'check', alias: 'tutor', check: 'rules_agreement' }))
    expect((await view('tutor')).canMatchMinors).toBe(true)
  })

  it('reads an expired check as expired and closes the gate again', async () => {
    const past = Date.now() - 1_000
    const res = await R.POST(
      req({ action: 'check', alias: 'tutor', check: 'rules_agreement', expiresAt: past }),
    )
    expect(res.status).toBe(200)
    const v = await view('tutor')
    expect(v.checks.rules_agreement?.expiresAt).toBe(past)
    expect(v.canMatchMinors).toBe(false)
  })

  it('refuses an unknown check name', async () => {
    expect((await R.POST(req({ action: 'check', alias: 'tutor', check: 'made_up' }))).status).toBe(
      400,
    )
  })

  it('files a report the reporter can see, without naming them to the other side', async () => {
    const res = (await (
      await R.POST(req({ action: 'report', alias: 'tutor', sessionId: 's1', other: 'learner' }))
    ).json()) as { reviewer: string | null }
    expect(res.reviewer).toBeNull()
    const mine = await view('tutor')
    expect(mine.filed.map((f) => f.sessionId)).toEqual(['s1'])
    expect(mine.filed[0]!.resolution).toBeNull()
    expect((await view('learner')).filed).toEqual([])
  })

  it('makes a guardian link, lists it, and revokes it', async () => {
    const made = (await (await R.POST(req({ action: 'link', alias: 'kid' }))).json()) as {
      linkId: string
    }
    expect((await view('kid')).links.map((l) => l.id)).toEqual([made.linkId])
    expect(
      (await R.POST(req({ action: 'revoke', alias: 'someone', linkId: made.linkId }))).status,
    ).toBe(404)
    expect(
      (await R.POST(req({ action: 'revoke', alias: 'kid', linkId: made.linkId }))).status,
    ).toBe(200)
    expect((await view('kid')).links).toEqual([])
  })
})
