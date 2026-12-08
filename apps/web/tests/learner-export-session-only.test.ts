/**
 * `/api/curriculum/learner-export` is a session's route, not a capability's.
 *
 * The handler asked `courseActor` for `content.read` on GET and `content.delete` on POST. Neither
 * says whose export it is: `content.read` is held by every reader of the workspace, and
 * `content.delete` is a capability no scope can give a key, so POST refused keys by accident
 * rather than by a rule. What comes back is the caller's own record as a file, and
 * `exportLearnerRecord` takes only their actor id.
 *
 * Two keys, one carrying `content.read` and one carrying nothing this route reads, refused on both
 * methods with the same sentence. The pair is the point: a gate that named a capability answers
 * them differently.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { TestMember } from './helpers/member-session'
import type { TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-export-session-')), 's.db')

let R: typeof import('../src/server/handlers/curriculum/learner-export/route')
let owner: TestOwner
let member: TestMember

const ORIGIN = 'http://localhost:3000'
const PATH = `${ORIGIN}/api/curriculum/learner-export`

type ExportBody = { fileName: string; markdown: string; counts: { submissions: number } }

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { makeTestOwner } = await import('./helpers/principal')
  const { makeTestMember } = await import('./helpers/member-session')
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'viewer' })
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  const courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  const a = client
    .insert(db.assignments)
    .values({ courseId, title: 'Still life', createdAt: 1, updatedAt: 1 })
    .returning()
    .all()[0]!
  for (const [userId, reference, text] of [
    [owner.actorId, 'OWNER1', 'the owner words'],
    [member.actorId, 'MEMBER1', 'the member words'],
    ['classmate', 'THEIRS', 'classmate secret words'],
  ] as const) {
    client.insert(db.enrollments).values({ courseId, userId, state: 'active' }).run()
    client
      .insert(db.submissions)
      .values({ assignmentId: a.id, userId, text, checksum: 'c', reference, submittedAt: 5 })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/learner-export/route')
})

describe('a session exports the record it owns', () => {
  it("exports the owner's own work and leaves a classmate's out", async () => {
    const res = await R.POST(
      owner.request('/api/curriculum/learner-export', { method: 'POST', json: {} }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as ExportBody
    expect(body.fileName.endsWith('.md')).toBe(true)
    expect(body.markdown).toContain('the owner words')
    expect(body.markdown).not.toContain('classmate secret words')
    expect(body.markdown).not.toContain('the member words')
    expect(body.counts.submissions).toBe(1)
  })

  it('answers a member about their own export and still refuses a query naming another learner', async () => {
    const res = await R.POST(
      member.request('/api/curriculum/learner-export', { method: 'POST', json: {} }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as ExportBody
    expect(body.markdown).toContain('the member words')
    expect(body.markdown).not.toContain('the owner words')

    const claimed = await R.GET(
      member.request('/api/curriculum/learner-export?learnerId=classmate'),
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
      const get = await R.GET(new Request(PATH, { headers: key.headers }))
      const getBody = (await get.json()) as { code?: string; error?: string }
      expect(get.status).toBe(403)
      expect(getBody.code).toBe('session_required')
      expect(getBody.error).toContain('export is their own record')

      const post = await R.POST(
        new Request(PATH, {
          method: 'POST',
          headers: { ...key.headers, 'content-type': 'application/json' },
          body: '{}',
        }),
      )
      const postBody = (await post.json()) as { code?: string; error?: string }
      expect(post.status).toBe(403)
      expect(postBody.code).toBe('session_required')
      expect(postBody.error).toContain('export is their own record')
    }
  })
})
