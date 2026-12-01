/** /api/social/tutor-sessions through the handler: schedule, confirm, note, missed, end. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sess-api-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-sessions/route')
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const list = async (alias: string) =>
  (await (await R.GET(new Request(`http://x/api?alias=${alias}`))).json()) as {
    sessions: { id: string; state: string; role: string; reportFiled: boolean }[]
  }

const START = Date.now() + 3_600_000
const END = START + 1_800_000
let sid = ''

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-sessions/route')
})

describe('tutor sessions API', () => {
  it('schedules a session both sides see', async () => {
    const res = (await (
      await R.POST(
        req({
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

  it('refuses a bad time and a stranger acting on the session', async () => {
    expect(
      (
        await R.POST(
          req({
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
    expect((await R.POST(req({ action: 'confirm', alias: 'zed', sessionId: sid }))).status).toBe(
      403,
    )
    expect((await R.POST(req({ action: 'confirm', alias: 'ann', sessionId: 'nope' }))).status).toBe(
      404,
    )
  })

  it('confirms from both sides and reads as held', async () => {
    const first = (await (
      await R.POST(req({ action: 'confirm', alias: 'ann', sessionId: sid }))
    ).json()) as { state: string }
    expect(first.state).toBe('scheduled')
    const second = (await (
      await R.POST(req({ action: 'confirm', alias: 'bob', sessionId: sid }))
    ).json()) as { state: string }
    expect(second.state).toBe('held')
  })

  it('keeps a note private until it is shared, and shows it in the view', async () => {
    await R.POST(
      req({ action: 'note', alias: 'ann', sessionId: sid, text: 'Bring the sheet', shared: false }),
    )
    const hidden = (await (
      await R.GET(new Request(`http://x/api?alias=bob&id=${sid}`))
    ).json()) as { session: { notes: { theirs: string | null } } }
    expect(hidden.session.notes.theirs).toBeNull()

    await R.POST(
      req({ action: 'note', alias: 'ann', sessionId: sid, text: 'Bring the sheet', shared: true }),
    )
    const shown = (await (await R.GET(new Request(`http://x/api?alias=bob&id=${sid}`))).json()) as {
      session: { notes: { theirs: string | null } }
    }
    expect(shown.session.notes.theirs).toBe('Bring the sheet')
    expect((await R.GET(new Request(`http://x/api?alias=zed&id=${sid}`))).status).toBe(404)
  })

  it('refuses marking missed before the end time, and ends with a safeguarding mark', async () => {
    expect((await R.POST(req({ action: 'missed', alias: 'ann', sessionId: sid }))).status).toBe(409)
    expect(
      (await R.POST(req({ action: 'end', alias: 'bob', sessionId: sid, forSafeguarding: true })))
        .status,
    ).toBe(200)
    expect((await list('ann')).sessions[0]!.reportFiled).toBe(true)
  })
})
