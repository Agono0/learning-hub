/**
 * `/api/curriculum/my-certificates` is a session's route, not a capability's (the ruling the
 * learner record took, 2026-12-08).
 *
 * The handler asked `courseActor` for `exam.read`. That capability says nothing about whose
 * certificates are being read: a key minted with `exam:read` carries it, so it listed its owner's
 * certificates with no person present. The list is the caller's own and the repo takes only their
 * actor id, so the session is what bounds it.
 *
 * Two keys, one carrying `exam.read` and one carrying nothing this route reads. The pair is the
 * point: a gate that named a capability answers them differently, and the second one would read
 * `capability_missing` and go looking for a scope that works. There is none.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { TestMember } from './helpers/member-session'
import type { TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mycert-session-')), 's.db')

let R: typeof import('../src/server/handlers/curriculum/my-certificates/route')
let owner: TestOwner
let member: TestMember

const ORIGIN = 'http://localhost:3000'
const PATH = `${ORIGIN}/api/curriculum/my-certificates`

type ListBody = { certificates: { code: string }[] }

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const { makeTestOwner } = await import('./helpers/principal')
  const { makeTestMember } = await import('./helpers/member-session')
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'viewer' })
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  for (const [userId, code] of [
    [owner.actorId, 'OWNER00001'],
    [member.actorId, 'MEMBER0001'],
  ] as const) {
    const courseId = client
      .insert(db.courses)
      .values({ trackId: track.id, title: `Course ${code}` })
      .returning()
      .all()[0]!.id
    client.insert(db.enrollments).values({ courseId, userId, state: 'active' }).run()
    client
      .insert(db.certificates)
      .values({
        courseId,
        userId,
        code,
        issuedAt: '2026-05-01T00:00:00.000Z',
        snapshot: {},
      })
      .run()
  }
  R = await import('../src/server/handlers/curriculum/my-certificates/route')
})

describe('a session lists the certificates it owns', () => {
  it("returns the owner's own certificate and nobody else's", async () => {
    const res = await R.GET(owner.request('/api/curriculum/my-certificates'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as ListBody
    expect(body.certificates.map((c) => c.code)).toEqual(['OWNER00001'])
  })

  it('answers a member about their own list and refuses a query that names another learner', async () => {
    const res = await R.GET(member.request('/api/curriculum/my-certificates'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as ListBody
    expect(body.certificates.map((c) => c.code)).toEqual(['MEMBER0001'])

    for (const q of ['userId', 'learnerId', 'actorId']) {
      const claimed = await R.GET(member.request(`/api/curriculum/my-certificates?${q}=someone`))
      expect(claimed.status).toBe(403)
    }
  })
})

describe('a key is refused, and told that no scope would help', () => {
  it('refuses a key carrying exam.read and one carrying none of it, with the same sentence', async () => {
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const scoped = mintRestrictedKey(owner, { scopes: ['exam:read'], origin: ORIGIN })
    const unscoped = mintRestrictedKey(owner, { scopes: ['automation:read'], origin: ORIGIN })

    for (const key of [scoped, unscoped]) {
      const res = await R.GET(new Request(PATH, { headers: key.headers }))
      const body = (await res.json()) as { code?: string; error?: string }
      expect(res.status).toBe(403)
      expect(body.code).toBe('session_required')
      expect(body.error).toContain('certificates are their own')
    }
  })
})
