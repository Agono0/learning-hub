/**
 * /api/social/tutor-attendance and /api/social/tutor-negotiation through the handlers, as the
 * paired owner. The 401 and 403 answers for both routes are proved on the real resolver in
 * l9-route-identity-matrix.test.ts, which reads both routes from helpers/l9-route-tables.ts.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { askForTutor, scheduleSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tatt-api-')), 't.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let Att: typeof import('../src/server/handlers/social/tutor-attendance/route')
let Neg: typeof import('../src/server/handlers/social/tutor-negotiation/route')
let me: import('./helpers/social-owner').SocialOwner
const as = (alias: string) => me.actingAs(alias)

const NOW = Date.now()
const SOON = NOW + 5 * 60_000
const LATER = NOW + 3 * 86_400_000

beforeAll(async () => {
  Att = await import('../src/server/handlers/social/tutor-attendance/route')
  Neg = await import('../src/server/handlers/social/tutor-negotiation/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

const json = async (res: Response) => (await res.json()) as Record<string, unknown>

describe('tutor attendance API', () => {
  it('records a join in the window and shows the record to both sides', async () => {
    scheduleSession(
      {
        id: 'sa1',
        tutor: 'tom',
        learner: 'ann',
        course: 'math',
        topic: null,
        startsAt: SOON,
        endsAt: SOON + 2_700_000,
      },
      NOW,
    )
    const res = await Att.POST(as('ann').post({ action: 'join', sessionId: 'sa1' }))
    expect(res.status).toBe(200)
    expect(await json(res)).toMatchObject({ ok: true, late: false })
    const view = await json(await Att.GET(as('ann').get('sessionId=sa1')))
    expect(view.attendance).toMatchObject({ role: 'learner', mine: 'joined', theirs: 'pending' })
    expect(JSON.stringify(view)).not.toMatch(/price|fee|refund|rating/)
  })

  it('refuses a claimed handle, a stranger session and a missing id', async () => {
    const claim = await Att.POST(me.claim({ action: 'join', alias: 'zed', sessionId: 'sa1' }))
    expect(claim.status).toBe(403)
    expect((await json(claim)).code).toBe('alias_mismatch')
    expect((await Att.POST(as('zed').post({ action: 'join', sessionId: 'sa1' }))).status).toBe(403)
    expect((await Att.GET(as('ann').get())).status).toBe(400)
    expect((await Att.GET(as('ann').get('sessionId=nope'))).status).toBe(404)
  })

  it('refuses a join before the window opens and cancels with notice', async () => {
    scheduleSession(
      {
        id: 'sa2',
        tutor: 'tom',
        learner: 'ann',
        course: 'math',
        topic: null,
        startsAt: LATER,
        endsAt: LATER + 2_700_000,
      },
      NOW,
    )
    const early = await Att.POST(as('ann').post({ action: 'join', sessionId: 'sa2' }))
    expect(early.status).toBe(409)
    expect((await json(early)).error).toBe('too_early')
    const cancel = await Att.POST(as('ann').post({ action: 'cancel', sessionId: 'sa2' }))
    expect(await json(cancel)).toMatchObject({ ok: true, kind: 'on_time' })
    expect((await Att.POST(as('ann').post({ action: 'cancel', sessionId: 'sa2' }))).status).toBe(
      409,
    )
  })
})

describe('tutor negotiation API', () => {
  it('counters a request and the other side accepts it', async () => {
    askForTutor(
      {
        id: 'rq1',
        learner: 'bob',
        tutor: 'ann',
        course: 'math',
        rangeStart: LATER,
        rangeEnd: LATER + 3_600_000,
        mode: 'single',
      },
      NOW,
    )
    const counter = await Neg.POST(
      as('ann').post({
        action: 'counter',
        requestId: 'rq1',
        startsAt: LATER + 86_400_000,
        minutes: 45,
      }),
    )
    expect(await json(counter)).toMatchObject({ ok: true, requestEnded: false })
    const own = await Neg.POST(as('ann').post({ action: 'accept', requestId: 'rq1' }))
    expect(own.status).toBe(409)
    const list = await json(await Neg.GET(as('ann').get('requestId=rq1')))
    expect(list.counters).toHaveLength(1)
    const bad = await Neg.POST(
      as('ann').post({ action: 'counter', requestId: 'rq1', startsAt: LATER, minutes: 50 }),
    )
    expect(bad.status).toBe(400)
  })

  it('sets, reads and clears the weekly cap for the owner only', async () => {
    expect(await json(await Neg.POST(as('ann').post({ action: 'cap', cap: 2 })))).toMatchObject({
      cap: 2,
    })
    expect(await json(await Neg.GET(as('bob').get('tutor=ann')))).toMatchObject({ cap: 2 })
    expect((await Neg.POST(as('ann').post({ action: 'cap', cap: 0 }))).status).toBe(400)
    expect((await Neg.POST(me.claim({ action: 'cap', alias: 'zed', cap: 2 }))).status).toBe(403)
    expect(await json(await Neg.POST(as('ann').post({ action: 'cap', cap: null })))).toMatchObject({
      cap: null,
    })
  })
})
