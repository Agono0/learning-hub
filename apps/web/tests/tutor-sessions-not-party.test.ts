/**
 * LH-AUTH: the handle behind /api/social/tutor-sessions is the owner's, derived on the server, so
 * a request cannot act as someone else by naming them. This pins the second half of the question:
 * a session that belongs to two other people cannot be read, changed or added to by the caller,
 * whichever action they send. The session is seeded straight into the repo, the way a peer path
 * would deliver it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-notparty-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-sessions/route')
let me: import('./helpers/social-owner').SocialOwner
const sid = 'ts_notparty'
const START = Date.now() - 7_200_000
const END = START + 1_800_000

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-sessions/route')
  me = await (await import('./helpers/social-owner')).socialOwner('zed')
  const { scheduleSession } = await import('@learning-hub/db/repos/tutor-sessions')
  const made = scheduleSession(
    { id: 'ts_notparty', tutor: 'tia', learner: 'lee', course: 'Math', topic: null, startsAt: START, endsAt: END },
    START - 1000,
  )
  expect(made.ok).toBe(true)
})

const bodies = () =>
  [
    { action: 'confirm', sessionId: sid },
    { action: 'missed', sessionId: sid },
    { action: 'note', sessionId: sid, text: 'x', shared: true },
    { action: 'rate', sessionId: sid, score: 5 },
    { action: 'note-add', sessionId: sid, body: 'x' },
    { action: 'end', sessionId: sid, forSafeguarding: false },
  ] as const

describe('a session between two other people', () => {
  it.each(bodies().map((b) => [b.action, b] as const))(
    '%s is refused with 403 not_party',
    async (_action, body) => {
      const res = await R.POST(me.post({ ...body }))
      const json = (await res.json()) as { ok: boolean; error: string }
      expect(res.status, JSON.stringify(json)).toBe(403)
      expect(json.ok).toBe(false)
      expect(json.error).toBe('not_party')
    },
  )

  it('refuses a follow-up proposal on it, and answering one the learner owns', async () => {
    const proposed = await R.POST(me.post({ action: 'followup-add', sessionId: sid, title: 'x' }))
    expect(proposed.status).toBe(403)
    expect(((await proposed.json()) as { error: string }).error).toBe('not_party')
    // The tutor's own proposal, seeded in the repo: the learner named on it is lee, not the caller.
    const { addSessionFollowup } = await import('@learning-hub/db/repos/tutor-notes')
    const seeded = addSessionFollowup({
      id: 'fu_notparty',
      sessionId: sid,
      tutor: 'tia',
      title: 'x',
      now: START,
    })
    expect(seeded.ok).toBe(true)
    for (const action of ['followup-accept', 'followup-decline'] as const) {
      const res = await R.POST(me.post({ action, followupId: 'fu_notparty' }))
      expect(res.status).toBe(403)
      expect(((await res.json()) as { error: string }).error).toBe('not_party')
    }
  })

  it('is invisible to the caller: not in the list, and a direct read answers 404', async () => {
    const list = (await (await R.GET(me.get())).json()) as { sessions: { id: string }[] }
    expect(list.sessions.map((s) => s.id)).not.toContain(sid)
    expect((await R.GET(me.get(`id=${sid}`))).status).toBe(404)
  })

  it('refuses a claimed handle on a read, naming a party does not make the caller one', async () => {
    me.get() // sets the owner's handle; the raw request below then claims another
    const res = await R.GET(new Request('http://x/api?alias=tia'))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('alias_mismatch')
    const claim = await R.POST(me.claim({ action: 'confirm', alias: 'tia', sessionId: sid }))
    expect(claim.status).toBe(403)
    expect(((await claim.json()) as { code: string }).code).toBe('alias_mismatch')
  })
})
