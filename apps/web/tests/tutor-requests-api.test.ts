/**
 * /api/social/tutor-requests through the handler: ask, answer, refusals.
 *
 * One person is at this install at a time (Option A): the owner asks as the learner, and answers as
 * the tutor by acting with the tutor's own handle. The other side of a request is the same row,
 * reached through the handle the request names.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-treq-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-requests/route')
let me: import('./helpers/social-owner').SocialOwner
const NOW = Date.now()
const as = (alias: string) => me.actingAs(alias)
const list = async (alias: string) =>
  (await (await R.GET(as(alias).get())).json()) as {
    incoming: { id: string; course: string }[]
    mine: { id: string; state: string; declineReason: string | null }[]
  }
const ask = (learner: string, tutor: string, extra: Record<string, unknown> = {}) => ({
  action: 'ask',
  learner,
  tutor,
  course: 'math',
  topic: 'fractions',
  rangeStart: NOW + 3_600_000,
  rangeEnd: NOW + 7_200_000,
  mode: 'single',
  ...extra,
})

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-requests/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

describe('nudgeFor', () => {
  it('passes the answer through when the count works', () => {
    expect(R.nudgeFor(() => true)).toBe(true)
    expect(R.nudgeFor(() => false)).toBe(false)
  })

  it('downgrades a broken count to absent, so the list still returns', () => {
    expect(
      R.nudgeFor(() => {
        throw new Error('count failed')
      }),
    ).toBe(false)
    expect(R.nudgeFor(() => undefined as unknown as boolean)).toBe(false)
  })
})

describe('tutor requests API', () => {
  it('sends an ask and shows it to the tutor and the learner', async () => {
    const res = await R.POST(as('ann').post(ask('ann', 'tom')))
    expect(res.status).toBe(200)
    expect((await list('tom')).incoming.map((r) => r.course)).toEqual(['math'])
    expect((await list('ann')).mine[0]!.state).toBe('pending')
  })

  it('refuses a decline without a reason from the list', async () => {
    const id = (await list('tom')).incoming[0]!.id
    const bad = await R.POST(
      as('tom').post({
        action: 'answer',
        alias: 'tom',
        requestId: id,
        answer: 'decline',
        reason: 'made_up',
      }),
    )
    expect(bad.status).toBe(400)
    const other = await R.POST(
      as('ann').post({ action: 'answer', alias: 'ann', requestId: id, answer: 'accept' }),
    )
    expect(other.status).toBe(403)
  })

  it('declines with a reason the learner sees, without any judgement of them', async () => {
    const id = (await list('tom')).incoming[0]!.id
    const res = await R.POST(
      as('tom').post({
        action: 'answer',
        alias: 'tom',
        requestId: id,
        answer: 'decline',
        reason: 'busy',
      }),
    )
    expect(res.status).toBe(200)
    const mine = (await list('ann')).mine[0]!
    expect(mine.state).toBe('declined')
    expect(mine.declineReason).toBe('busy')
    expect((await list('tom')).incoming).toEqual([])
  })

  it('refuses a second answer and an ask to yourself', async () => {
    const again = await R.POST(
      as('tom').post({
        action: 'answer',
        alias: 'tom',
        requestId: (await list('ann')).mine[0]!.id,
        answer: 'accept',
      }),
    )
    expect(again.status).toBe(409)
    expect((await R.POST(as('ann').post(ask('ann', 'ann')))).status).toBe(400)
  })

  it('stops asking a tutor who declined twice', async () => {
    await R.POST(as('ann').post(ask('ann', 'tom')))
    const id = (await list('tom')).incoming[0]!.id
    await R.POST(
      as('tom').post({
        action: 'answer',
        alias: 'tom',
        requestId: id,
        answer: 'decline',
        reason: 'busy',
      }),
    )
    const third = await R.POST(as('ann').post(ask('ann', 'tom')))
    expect(third.status).toBe(409)
    expect(((await third.json()) as { error: string }).error).toBe('declined_twice')
  })

  it('lists the caller own requests when no alias is passed', async () => {
    const own = await R.GET(new Request('http://x/api'))
    expect(own.status).toBe(200)
    expect(((await own.json()) as { mine: unknown[] }).mine.length).toBeGreaterThan(0)
  })
})
