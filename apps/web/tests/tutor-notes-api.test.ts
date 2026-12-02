/**
 * /api/social/tutor-sessions notes and follow-ups (SOC-404) through the handler: a note reaches
 * both sides, a proposal enters the planner only when the learner accepts, and the tutor's read
 * never carries the outcome.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-notes-api-')), 'n.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-sessions/route')
let me: import('./helpers/social-owner').SocialOwner
const as = (alias: string) => me.actingAs(alias)

const START = Date.now() - 7_200_000
const END = START + 1_800_000
let sid = ''

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-sessions/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

const post = async (alias: string, body: Record<string, unknown>) => R.POST(as(alias).post(body))

describe('session notes and follow-ups API', () => {
  it('schedules the session the notes hang off', async () => {
    const res = (await (
      await post('ann', {
        action: 'schedule',
        alias: 'ann',
        tutor: 'ann',
        learner: 'bob',
        course: 'Math',
        startsAt: START,
        endsAt: END,
      })
    ).json()) as { sessionId: string }
    sid = res.sessionId
    expect(sid).toMatch(/^ts_/)
  })

  it('takes a note from the tutor and shows it to the learner', async () => {
    const saved = await post('ann', {
      action: 'note-add',
      alias: 'ann',
      sessionId: sid,
      body: 'Bring the fractions sheet',
    })
    expect(saved.status).toBe(200)
    expect(((await saved.json()) as { noteId: string }).noteId).toMatch(/^sn_/)
    const read = (await (await R.GET(as('bob').get(`notes=${sid}`))).json()) as {
      notes: { body: string; author: string }[]
    }
    expect(read.notes).toHaveLength(1)
    expect(read.notes[0]).toMatchObject({ author: 'ann', body: 'Bring the fractions sheet' })
  })

  it('refuses an empty note, a note past the limit, and a stranger reading', async () => {
    expect(
      (await post('ann', { action: 'note-add', alias: 'ann', sessionId: sid, body: '   ' })).status,
    ).toBe(400)
    expect(
      (
        await post('ann', {
          action: 'note-add',
          alias: 'ann',
          sessionId: sid,
          body: 'a'.repeat(1001),
        })
      ).status,
    ).toBe(400)
    expect((await R.GET(as('zed').get(`notes=${sid}`))).status).toBe(403)
  })

  it('proposes a follow-up with no task behind it, and the tutor cannot see the answer', async () => {
    const res = (await (
      await post('ann', {
        action: 'followup-add',
        alias: 'ann',
        sessionId: sid,
        title: 'Practise fractions',
      })
    ).json()) as { followupId: string }
    const followupId = res.followupId
    expect(followupId).toMatch(/^fu_/)

    const tutorBefore = (await (await R.GET(as('ann').get(`followups=${sid}`))).json()) as {
      followups: Record<string, unknown>[]
    }
    expect(tutorBefore.followups[0]).toEqual({
      id: followupId,
      title: 'Practise fractions',
      dueAt: null,
      link: null,
    })

    const learnerBefore = (await (await R.GET(as('bob').get(`followups=${sid}`))).json()) as {
      followups: { state: string; taskId: number | null }[]
    }
    expect(learnerBefore.followups[0]).toMatchObject({ state: 'proposed', taskId: null })

    const accepted = (await (
      await post('bob', { action: 'followup-accept', alias: 'bob', followupId })
    ).json()) as { state: string; taskId: number }
    expect(accepted.state).toBe('accepted')
    expect(typeof accepted.taskId).toBe('number')

    const tutorAfter = (await (await R.GET(as('ann').get(`followups=${sid}`))).json()) as {
      followups: Record<string, unknown>[]
    }
    expect(tutorAfter.followups[0]).toEqual({
      id: followupId,
      title: 'Practise fractions',
      dueAt: null,
      link: null,
    })
  })

  it('keeps a declined proposal declined and refuses a second answer', async () => {
    const res = (await (
      await post('ann', {
        action: 'followup-add',
        alias: 'ann',
        sessionId: sid,
        title: 'Read chapter 3',
      })
    ).json()) as { followupId: string }
    const declined = (await (
      await post('bob', { action: 'followup-decline', alias: 'bob', followupId: res.followupId })
    ).json()) as { state: string; taskId: number | null }
    expect(declined).toEqual({ ok: true, state: 'declined', taskId: null })
    const again = await post('bob', {
      action: 'followup-accept',
      alias: 'bob',
      followupId: res.followupId,
    })
    expect(again.status).toBe(409)
    const learner = (await (await R.GET(as('bob').get(`followups=${sid}`))).json()) as {
      followups: { title: string; state: string }[]
    }
    expect(learner.followups.map((f) => [f.title, f.state])).toEqual([
      ['Practise fractions', 'accepted'],
      ['Read chapter 3', 'declined'],
    ])
  })

  it('refuses a learner proposing and a tutor answering', async () => {
    const asLearner = await post('bob', {
      action: 'followup-add',
      alias: 'bob',
      sessionId: sid,
      title: 'Do my homework',
    })
    expect(asLearner.status).toBe(403)
    const list = (await (await R.GET(as('bob').get(`followups=${sid}`))).json()) as {
      followups: { id: string }[]
    }
    const asTutor = await post('ann', {
      action: 'followup-accept',
      alias: 'ann',
      followupId: list.followups[0]!.id,
    })
    expect(asTutor.status).toBe(403)
  })
})
