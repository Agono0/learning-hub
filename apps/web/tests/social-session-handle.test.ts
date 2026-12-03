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
      const src = readFileSync(join(dir, f), 'utf8')
      expect(src, f).not.toMatch(/alias=\$\{/)
      expect(src, f).not.toMatch(/\n\s+alias,\n\s+[a-zA-Z]+:/)
    }
  })
})
