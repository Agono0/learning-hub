/** /api/social/reports through the handler: filing, the receipt, routing, reading, closing. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-srapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/reports/route')
let me: import('./helpers/social-owner').SocialOwner
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)

beforeAll(async () => {
  R = await import('../src/server/handlers/social/reports/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
})

describe('reports API', () => {
  it('files a report with three ids and returns a receipt with no reported content', async () => {
    const res = await R.POST(
      req({
        action: 'file',
        alias: 'sam',
        subjectKind: 'group',
        subjectId: 'g1',
        category: 'harassment',
        note: 'they keep going',
        attachments: ['m1', 'm2', 'm3'],
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      report: { attachments: string[]; routing: string }
      receipt: string
      notice: string
    }
    expect(body.report.attachments).toEqual(['m1', 'm2', 'm3'])
    expect(body.receipt).toContain('will not be told what action was taken')
    expect(body.notice).toBe('filed')
  })

  it('routes a report about a leader outside the group and says so', async () => {
    const res = await R.POST(
      req({
        action: 'file',
        alias: 'sam',
        subjectKind: 'person',
        subjectId: 'lea',
        category: 'other',
        subjectRole: 'leader',
      }),
    )
    const body = (await res.json()) as { report: { routing: string }; notice: string }
    expect(body.report.routing).toBe('moderation')
    expect(body.notice).toBe('went_outside')
  })

  it('refuses a bad subject and a sixth open report', async () => {
    expect(
      (
        await R.POST(
          req({
            action: 'file',
            alias: 'kim',
            subjectKind: 'everything',
            subjectId: 'x',
            category: 'spam',
          }),
        )
      ).status,
    ).toBe(400)
    for (let i = 0; i < 5; i++) {
      await R.POST(
        req({
          action: 'file',
          alias: 'kim',
          subjectKind: 'group',
          subjectId: `k${i}`,
          category: 'spam',
        }),
      )
    }
    expect(
      (
        await R.POST(
          req({
            action: 'file',
            alias: 'kim',
            subjectKind: 'group',
            subjectId: 'k9',
            category: 'spam',
          }),
        )
      ).status,
    ).toBe(409)
  })

  it('refuses a leader read and records a moderator read', async () => {
    const mine = (await (await R.GET(as('sam').get())).json()) as {
      reports: { id: string }[]
    }
    const id = mine.reports[0]!.id
    expect((await R.POST(req({ action: 'read', alias: 'lea', id, role: 'leader' }))).status).toBe(
      403,
    )
    const read = await R.POST(req({ action: 'read', alias: 'mod', id, role: 'moderator' }))
    expect(((await read.json()) as { reads: number }).reads).toBe(1)
  })

  it('closes a report with a reason code, and refuses a close from a non moderator', async () => {
    const mine = (await (await R.GET(as('sam').get())).json()) as {
      reports: { id: string }[]
    }
    const id = mine.reports[0]!.id
    expect(
      (
        await R.POST(
          req({
            action: 'close',
            alias: 'lea',
            id,
            role: 'leader',
            state: 'closed_without_action',
          }),
        )
      ).status,
    ).toBe(403)
    const closed = await R.POST(
      req({
        action: 'close',
        alias: 'mod',
        id,
        role: 'moderator',
        state: 'closed_without_action',
        reason: 'unfounded',
      }),
    )
    expect(((await closed.json()) as { report: { state: string } }).report.state).toBe(
      'closed_without_action',
    )
  })
})
