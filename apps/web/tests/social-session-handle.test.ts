/** A social page never sends its own handle: the server fills it in from the session. */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { getTutorProfile } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-social-handle-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutors/route')
let me: import('./helpers/social-owner').SocialOwner

const profile = {
  action: 'profile',
  zone: 'Africa/Cairo',
  paused: false,
  courses: ['Math'],
  taughtBefore: [],
}

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutors/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

describe('the handle comes from the session', () => {
  it('accepts a body with no alias and saves under the session handle', async () => {
    const res = await R.POST(me.claim(profile))
    expect(res.status).toBe(200)
    expect(getTutorProfile('ann')?.courses).toEqual(['Math'])
  })

  it('treats an empty alias as absent', async () => {
    const res = await R.POST(me.claim({ ...profile, alias: '  ' }))
    expect(res.status).toBe(200)
  })

  it('still refuses a body that names another handle', async () => {
    const res = await R.POST(me.claim({ ...profile, alias: 'bob' }))
    expect(res.status).toBe(403)
  })

  it('leaves malformed bodies with their usual 400', async () => {
    const bad = new Request('http://x/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    })
    await me.get()
    expect(
      (await R.POST(me.request('/api/social/tutors', { method: 'POST', json: undefined }))).status,
    ).toBeGreaterThanOrEqual(400)
    expect((await R.POST(bad)).status).toBeGreaterThanOrEqual(400)
  })
})

/**
 * The one panel still allowed to carry the handle, and the reason, in the file where the next
 * person will read it.
 *
 * `TutorRequestsPanel` sends `learner: alias` in the POST body to `/api/social/tutor-requests`, and
 * that handler refuses the request when `body.learner !== caller.alias` (403, an anti-spoofing
 * check, `src/server/handlers/social/tutor-requests/route.ts`). The client and the server disagree
 * about who names the learner: the client names it, the server checks it. Moving the name to the
 * session - the server takes the caller's alias and only refuses a body that names a DIFFERENT one
 * - is a contract change on a social endpoint plus every caller of it, not a prop deletion, so it
 * is deferred rather than half-done. Every other panel already takes no alias at all.
 */
const PENDING_HANDLE_FROM_SESSION = new Set(['TutorRequestsPanel.tsx'])

describe('social panels', () => {
  it('do not put their own handle in a request URL or body', () => {
    const dir = resolve(__dirname, '../src/components')
    const files = readdirSync(dir).filter(
      (f) =>
        /^(Tutor|Guild|Group|Community|Copyright|Enforcement|Moderation|Presence|Safeguarding|SharedDecks|SocialLimits|StudyBuddies|SubjectReport)/.test(
          f,
        ) && f.endsWith('Panel.tsx'),
    )
    expect(files.length).toBeGreaterThan(15)
    for (const f of files) {
      if (PENDING_HANDLE_FROM_SESSION.has(f)) continue
      const src = readFileSync(join(dir, f), 'utf8')
      expect(src, f).not.toMatch(/alias=\$\{/)
      expect(src, f).not.toMatch(/\n\s+alias,\n\s+[a-zA-Z]+:/)
    }
  })
})
