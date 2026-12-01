/**
 * /api/social/tutor-sessions through the handler: schedule, confirm, note, missed, end.
 *
 * The session has two sides. The person at this install acts with each side's own handle in turn
 * (Option A: the two-sided exchange is one local row until the peer path carries the other side).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sess-api-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-sessions/route')
let me: import('./helpers/social-owner').SocialOwner
const as = (alias: string) => me.actingAs(alias)
const list = async (alias: string) =>
  (await (await R.GET(as(alias).get())).json()) as {
    sessions: { id: string; state: string; role: string; reportFiled: boolean }[]
  }
const view = async (alias: string, id: string) =>
  (await (await R.GET(as(alias).get(`id=${id}`))).json()) as {
    session: { notes: { theirs: string | null } }
  }

const START = Date.now() + 3_600_000
const END = START + 1_800_000
let sid = ''

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-sessions/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

describe('tutor sessions API', () => {
  it('schedules a session both sides see', async () => {
    const res = (await (
      await R.POST(
        as('ann').post({
          action: 'schedule',
          alias: 'ann',
          tutor: 'ann',
          learner: 'bob',
          course: 'Math',
          startsAt: START,
          endsAt: END,
        }),
      )
    ).json()) as { sessionId: string }
    sid = res.sessionId
    expect(sid).toMatch(/^ts_/)
    expect((await list('ann')).sessions[0]).toMatchObject({ id: sid, role: 'tutor' })
    expect((await list('bob')).sessions[0]).toMatchObject({ role: 'learner' })
    expect((await list('zed')).sessions).toEqual([])
  })

  it('refuses a bad time and a claimed handle', async () => {
    expect(
      (
        await R.POST(
          as('ann').post({
            action: 'schedule',
            alias: 'ann',
            tutor: 'ann',
            learner: 'bob',
            course: 'Math',
            startsAt: END,
            endsAt: START,
          }),
        )
      ).status,
    ).toBe(400)
    const stranger = await R.POST(me.claim({ action: 'confirm', alias: 'zed', sessionId: sid }))
    expect(stranger.status).toBe(403)
    expect(((await stranger.json()) as { code: string }).code).toBe('alias_mismatch')
    expect(
      (await R.POST(as('ann').post({ action: 'confirm', alias: 'ann', sessionId: 'nope' }))).status,
    ).toBe(404)
  })

  it('confirms from both sides and reads as held', async () => {
    const first = (await (
      await R.POST(as('ann').post({ action: 'confirm', alias: 'ann', sessionId: sid }))
    ).json()) as { state: string }
    expect(first.state).toBe('scheduled')
    const second = (await (
      await R.POST(as('bob').post({ action: 'confirm', alias: 'bob', sessionId: sid }))
    ).json()) as { state: string }
    expect(second.state).toBe('held')
  })

  it('keeps a note private until it is shared, and shows it in the view', async () => {
    await R.POST(
      as('ann').post({
        action: 'note',
        alias: 'ann',
        sessionId: sid,
        text: 'Bring the sheet',
        shared: false,
      }),
    )
    const hidden = await view('bob', sid)
    expect(hidden.session.notes.theirs).toBeNull()

    await R.POST(
      as('ann').post({
        action: 'note',
        alias: 'ann',
        sessionId: sid,
        text: 'Bring the sheet',
        shared: true,
      }),
    )
    const shown = await view('bob', sid)
    expect(shown.session.notes.theirs).toBe('Bring the sheet')
    // Someone outside the session cannot read it, and cannot claim to be in it either.
    expect((await R.GET(as('zed').get(`id=${sid}`))).status).toBe(404)
  })

  it('refuses marking missed before the end time, and ends with a safeguarding mark', async () => {
    expect(
      (await R.POST(as('ann').post({ action: 'missed', alias: 'ann', sessionId: sid }))).status,
    ).toBe(409)
    expect(
      (
        await R.POST(
          as('bob').post({ action: 'end', alias: 'bob', sessionId: sid, forSafeguarding: true }),
        )
      ).status,
    ).toBe(200)
    expect((await list('ann')).sessions[0]!.reportFiled).toBe(true)
  })
})
