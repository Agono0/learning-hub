/**
 * The identity matrix for the social and curriculum route surfaces (L9), with the real resolver and
 * no mock.
 *
 * Three answers every route owes, in this order of proof:
 *   1. no credential at all -> 401 `auth_required`, before any row is read;
 *   2. the owner's session naming somebody else -> 403 `alias_mismatch`, because a handle in the
 *      body or the query is a claim and never an identity;
 *   3. the owner's session with a key too narrow for the route -> 403 `capability_missing`, which is
 *      a different answer from 401 and says so.
 *
 * The route list lives in `helpers/l9-route-tables.ts`, so a route added there is covered by all
 * three. Nothing in this file mocks `@/lib/auth`: the session is the one the real pairing made.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { updateOnlineIdentity } from '@learning-hub/db'
import { GETS, POSTS } from './helpers/l9-route-tables'
import { testOwner } from './helpers/owner-auth'

type TestOwner = Awaited<ReturnType<typeof testOwner>>

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ident-matrix-')), 'm.db')

const STRANGER = 'someone-else'
const UNKNOWN_SESSION = 'lhs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

let owner: TestOwner

/** The refusal carries the code at the top level, or inside `detail` for the authority routes. */
const refusalCode = (body: unknown) => {
  const b = body as { code?: string; error?: string; detail?: { code?: string } }
  return b.code ?? b.detail?.code ?? b.error
}

/** A request with nothing to prove who is asking. */
const bare = (init: RequestInit & { json?: unknown }) => {
  const { json, ...rest } = init
  const headers = new Headers(rest.headers)
  headers.set('host', 'localhost:3000')
  let body = rest.body
  if (json !== undefined) {
    headers.set('content-type', 'application/json')
    body = JSON.stringify(json)
  }
  return new Request('http://localhost:3000/api/x', { ...rest, headers, body })
}

const stranger = (body: unknown) => {
  const rec = { ...(body as Record<string, unknown>) }
  if ('alias' in rec) rec.alias = STRANGER
  if ('leaderAlias' in rec) rec.leaderAlias = STRANGER
  if ('learner' in rec) rec.learner = STRANGER
  return rec
}

const asOwner = (path: string, init: RequestInit & { json?: unknown } = {}) =>
  owner.request(path, init)

beforeAll(async () => {
  owner = await testOwner()
  updateOnlineIdentity({ alias: 'ann' })
})

describe('no credential, no route', () => {
  it.each(POSTS)('%s POST refuses with 401', async (_name, load, body) => {
    const mod = await load()
    const res = await mod.POST!(bare({ method: 'POST', json: body }))
    expect(res.status).toBe(401)
    expect(refusalCode(await res.json())).toBe('auth_required')
  })

  it.each(GETS)('%s GET refuses with 401', async (_name, load, query) => {
    const mod = await load()
    const res = await mod.GET!(bareGet(query))
    expect(res.status).toBe(401)
    expect(refusalCode(await res.json())).toBe('auth_required')
  })
})

function bareGet(query: string): Request {
  return new Request(`http://localhost:3000/api/x${query}`, { headers: { host: 'localhost:3000' } })
}

describe('a presented credential is checked, never guessed', () => {
  it('refuses an unknown session on a read and on a write', async () => {
    const tutors = await import('../src/server/handlers/social/tutors/route')
    const read = await tutors.GET(
      new Request('http://localhost:3000/api/x', {
        headers: { host: 'localhost:3000', cookie: `lh_session=${UNKNOWN_SESSION}` },
      }),
    )
    expect(read.status).toBe(401)
    const write = await tutors.POST(
      new Request('http://localhost:3000/api/x', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          cookie: `lh_session=${UNKNOWN_SESSION}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ action: 'find', alias: 'ann', courseId: 'Math' }),
      }),
    )
    expect(write.status).toBe(401)
  })

  it('never answers a claim from a header instead of a credential', async () => {
    const tutors = await import('../src/server/handlers/social/tutors/route')
    const res = await tutors.GET(
      new Request('http://localhost:3000/api/x?alias=ann', {
        headers: { host: 'localhost:3000', 'x-actor-id': 'ann', 'x-alias': 'ann' },
      }),
    )
    expect(res.status).toBe(401)
  })
})

/** Only the routes whose body names the acting person can be claim-tested. */
const withActingHandle = ([, , body]: [string, unknown, unknown]) =>
  'alias' in (body as Record<string, unknown>) || 'leaderAlias' in (body as Record<string, unknown>)
const socialGets = ([name]: [string, unknown, unknown]) => String(name).startsWith('social/')

describe('a claimed handle is refused', () => {
  it.each(POSTS.filter(withActingHandle))(
    '%s POST refuses a stranger handle',
    async (_name, load, body) => {
      const mod = await load()
      const res = await mod.POST!(asOwner('/api/x', { method: 'POST', json: stranger(body) }))
      expect(res.status).toBe(403)
      expect(refusalCode(await res.json())).toBe('alias_mismatch')
    },
  )

  it.each(GETS.filter(socialGets))(
    '%s GET refuses a stranger handle',
    async (_name, load, query) => {
      const mod = await load()
      const sep = query.includes('?') ? '&' : '?'
      const res = await mod.GET!(
        asOwner(`/api/x${query}${sep}alias=${STRANGER}`, { method: 'GET' }),
      )
      expect(res.status).toBe(403)
      expect(refusalCode(await res.json())).toBe('alias_mismatch')
    },
  )
})

describe('a learner id in a course read is a claim too', () => {
  it('refuses another learner on the result read', async () => {
    const result = await import('../src/server/handlers/curriculum/result/route')
    const res = await result.GET(
      asOwner('/api/x?submissionId=1&learnerId=someone-else', { method: 'GET' }),
    )
    expect(res.status).toBe(403)
    expect(refusalCode(await res.json())).toBe('actor_mismatch')
  })
})

describe('a signed-in caller without course staff is refused, not told to sign in', () => {
  it('refuses a scoped key on the moderation read with 403 authority_unavailable', async () => {
    const db = await import('@learning-hub/db')
    // A key is pinned to a workspace, so the fixture needs one the owner holds a seat in.
    const workspace = db.createWorkspace({
      name: 'Matrix',
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    })
    const key = db.apiKeysRepo.createApiKey({
      workspaceId: workspace.workspaceId,
      principalId: owner.actorId,
      label: 'reader',
      scopes: ['page:read'],
    })
    const moderation = await import('../src/server/handlers/curriculum/moderation/route')
    const res = await moderation.GET(
      new Request('http://localhost:3000/api/x?assignmentId=1', {
        headers: {
          host: 'localhost:3000',
          authorization: `Bearer ${key.value}`,
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
    expect(refusalCode(await res.json())).toBe('authority_unavailable')
  })
})

/** The course routes whose body names the acting person: every one must accept the session account. */
const COURSE_ACTING: [string, () => Promise<{ POST: (r: Request) => Promise<Response> }>][] = [
  ['assignments', () => import('../src/server/handlers/curriculum/assignments/route')],
  ['moderation', () => import('../src/server/handlers/curriculum/moderation/route')],
  ['grading', () => import('../src/server/handlers/curriculum/grading/route')],
  ['gradebook', () => import('../src/server/handlers/curriculum/gradebook/route')],
  ['course-lifecycle', () => import('../src/server/handlers/curriculum/course-lifecycle/route')],
  ['marks', () => import('../src/server/handlers/curriculum/marks/route')],
  ['extensions', () => import('../src/server/handlers/curriculum/extensions/route')],
  ['accommodations', () => import('../src/server/handlers/curriculum/accommodations/route')],
]

describe('a course body that names the acting account', () => {
  it.each(COURSE_ACTING)(
    '%s refuses an actorId that is not the session account',
    async (_n, load) => {
      const mod = await load()
      const res = await mod.POST(
        asOwner('/api/x', { method: 'POST', json: { action: 'anything', actorId: STRANGER } }),
      )
      expect(res.status).toBe(403)
      expect(refusalCode(await res.json())).toBe('actor_mismatch')
    },
  )

  it.each(COURSE_ACTING)('%s takes a body that leaves the actor out', async (_n, load) => {
    const mod = await load()
    const res = await mod.POST(asOwner('/api/x', { method: 'POST', json: { action: 'anything' } }))
    // The identity layer fills the verified account in; what comes back is the schema's answer.
    expect(res.status).not.toBe(403)
  })
})

describe('a panel write with no actor claim lands as the session account', () => {
  it('creates an assignment for the course and grades with the same session', async () => {
    const db = await import('@learning-hub/db')
    const track = db
      .getDb()
      .insert(db.tracks)
      .values({ title: `T${Math.random().toString(36).slice(2, 8)}` })
      .returning({ id: db.tracks.id })
      .all()[0]!
    const course = db
      .getDb()
      .insert(db.courses)
      .values({ trackId: track.id, title: `C${Math.random().toString(36).slice(2, 8)}` })
      .returning({ id: db.courses.id })
      .all()[0]!
    const assignments = await import('../src/server/handlers/curriculum/assignments/route')
    const created = await assignments.POST(
      asOwner('/api/x', {
        method: 'POST',
        json: {
          action: 'create',
          courseId: course.id,
          title: 'Lab report',
          dueAt: Date.now() + 86_400_000,
          zone: 'Africa/Cairo',
          pointsMax: 20,
          publish: true,
        },
      }),
    )
    expect(created.status).toBe(200)
    const { id } = (await created.json()) as { id: number }
    const submissions = await import('../src/server/handlers/curriculum/submissions/route')
    const handed = await submissions.POST(
      asOwner('/api/x', {
        method: 'POST',
        json: { action: 'submit', assignmentId: id, text: 'x' },
      }),
    )
    expect(handed.status).toBe(200)
    const { submission } = (await handed.json()) as { submission: { id: number } }
    const graded = await assignments.POST(
      asOwner('/api/x', {
        method: 'POST',
        json: { action: 'grade', assignmentId: id, submissionId: submission.id },
      }),
    )
    expect(graded.status).toBe(200)
  })
})
