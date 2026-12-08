/**
 * `/api/curriculum/learner-record` is a session's route, not a capability's (ruled 2026-12-08).
 *
 * The handler used to ask `courseActor` for `content.read` on GET and `study.state` on POST.
 * Neither names whose record is being read: `page:read` carries `content.read`, so an
 * owner-minted key could read the owner's learner record with no person present, and `study.state`
 * is a capability no scope can give a key at all, so POST refused keys for the wrong reason. The
 * row is the caller's own in one course, so the course scopes it and the session is what bounds it.
 *
 * Two keys, one carrying `content.read` and one carrying nothing this route reads. The pair is the
 * point: a gate that named a capability answers them differently, and the second one would read
 * `capability_missing` and go looking for a scope that works. There is none.
 *
 * Every request goes through the real handler with a real credential - an owner session, a member
 * session and two real keys - so the refusal is a real refusal rather than a stub answering.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { TestMember } from './helpers/member-session'
import type { TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-record-session-')), 's.db')

let R: typeof import('../src/server/handlers/curriculum/learner-record/route')
let owner: TestOwner
let member: TestMember
let courseId = 0

const ORIGIN = 'http://localhost:3000'

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { makeTestOwner } = await import('./helpers/principal')
  const { makeTestMember } = await import('./helpers/member-session')
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'viewer' })
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  const a = client
    .insert(db.assignments)
    .values({ courseId, title: 'Still life', createdAt: 1, updatedAt: 1 })
    .returning()
    .all()[0]!
  for (const [userId, reference] of [
    [owner.actorId, 'OWNER1'],
    [member.actorId, 'MEMBER1'],
  ] as const) {
    client.insert(db.enrollments).values({ courseId, userId, state: 'active' }).run()
    client.insert(db.submissions).values({
      assignmentId: a.id,
      userId,
      text: 'work',
      checksum: 'c',
      reference,
      submittedAt: 5,
    })
  }
  R = await import('../src/server/handlers/curriculum/learner-record/route')
})

type RecordBody = { record: { submissions: { reference: string }[]; enrolled: boolean } }

describe('a session reads the record it owns', () => {
  it("returns the owner's own record, so the owner path did not move", async () => {
    const res = await R.GET(owner.request(`/api/curriculum/learner-record?courseId=${courseId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as RecordBody
    expect(body.record.submissions.map((s) => s.reference)).toEqual(['OWNER1'])
    expect(body.record.enrolled).toBe(true)
  })

  it('answers a member about their own record and nobody else', async () => {
    const res = await R.GET(member.request(`/api/curriculum/learner-record?courseId=${courseId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as RecordBody
    expect(body.record.submissions.map((s) => s.reference)).toEqual(['MEMBER1'])

    const claimed = await R.GET(
      member.request(`/api/curriculum/learner-record?courseId=${courseId}&learnerId=someone`),
    )
    expect(claimed.status).toBe(403)
  })
})

describe('a key is refused, and told that no scope would help', () => {
  it('refuses both methods to a key carrying content.read and to one carrying none of it', async () => {
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const scoped = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
    const unscoped = mintRestrictedKey(owner, { scopes: ['automation:read'], origin: ORIGIN })

    for (const key of [scoped, unscoped]) {
      const get = await R.GET(
        new Request(`${ORIGIN}/api/curriculum/learner-record?courseId=${courseId}`, {
          headers: key.headers,
        }),
      )
      const getBody = (await get.json()) as { code?: string; error?: string }
      expect(get.status).toBe(403)
      expect(getBody.code).toBe('session_required')
      expect(getBody.error).toContain('learner record is the learner')

      const post = await R.POST(
        new Request(`${ORIGIN}/api/curriculum/learner-record`, {
          method: 'POST',
          headers: { ...key.headers, 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'ack', courseId }),
        }),
      )
      const postBody = (await post.json()) as { code?: string; error?: string }
      expect(post.status).toBe(403)
      expect(postBody.code).toBe('session_required')
      expect(postBody.error).toContain('learner record is the learner')
    }
  })
})
