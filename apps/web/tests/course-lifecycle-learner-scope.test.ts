/**
 * /api/curriculum/course-lifecycle — the learner reads are scoped to the caller.
 *
 * Before this guard the learner branches of GET answered with no principal at all: an anonymous
 * client could pass any `userId` and read that learner's extension status and certificate state.
 * Three answers, kept separate:
 *   1. no credential -> 401 on every branch, including the learner ones;
 *   2. a learner naming another learner -> 403 `actor_mismatch`;
 *   3. course staff naming another learner -> 200 with that learner's data.
 * The management branches keep their own refusal, which is what they had before.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lifecycle-scope-')), 's.db')

// The real resolver, with one addition: a request carrying `x-test-as: learner` resolves as a
// signed-in learner with no capabilities. Nothing else is mocked, so the owner's session is the
// one the real pairing made.
vi.mock('@/lib/auth', async (orig) => {
  const actual = (await orig()) as typeof import('@/lib/auth')
  return {
    ...actual,
    requirePrincipal: async (
      req: Request,
      opts?: { capability?: string; workspaceId?: string },
    ) => {
      if (req.headers.get('x-test-as') === 'learner') {
        return { actorId: 'learner-1', workspaceId: 'ws-1', capabilities: [], via: 'session' }
      }
      return actual.requirePrincipal(req, opts)
    },
  }
})

const OTHER = 'learner-2'
const RETIRED_AT = 1_893_000_000_000
const DUE_AT = 1_893_456_000_000

type Route = typeof import('../src/server/handlers/curriculum/course-lifecycle/route')
let R: Route
let owner: Awaited<ReturnType<typeof import('./helpers/owner-auth').testOwner>>
let courseId = 0
let trackId = 0

const path = (q: string) => `/api/curriculum/course-lifecycle?${q}`
const asLearner = (q: string) =>
  new Request(`http://localhost${path(q)}`, {
    headers: { 'x-test-as': 'learner', host: 'localhost' },
  })
const bare = (q: string) =>
  new Request(`http://localhost${path(q)}`, { headers: { host: 'localhost' } })
const asOwner = (q: string) => owner.request(path(q))

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  R = await import('../src/server/handlers/curriculum/course-lifecycle/route')
  owner = await (await import('./helpers/owner-auth')).testOwner()

  trackId = client.insert(db.tracks).values({ title: 'Scope', slug: 'scope' }).returning().all()[0]!
    .id
  courseId = client
    .insert(db.courses)
    .values({ trackId, title: 'Scoped', slug: 'scoped', order: 1, retiredAt: RETIRED_AT })
    .returning()
    .all()[0]!.id
  const assignmentId = client
    .insert(db.assignments)
    .values({
      courseId,
      title: 'Essay',
      createdAt: RETIRED_AT,
      updatedAt: RETIRED_AT,
    })
    .returning()
    .all()[0]!.id
  // An extension past the retirement date: the learner keeps the later due time.
  client
    .insert(db.extensions)
    .values({
      assignmentId,
      userId: OTHER,
      newDueAt: DUE_AT,
      grantedBy: 'owner',
      createdAt: RETIRED_AT,
    })
    .run()
})

describe('no credential', () => {
  it.each([
    ['course', () => `courseId=${courseId}`],
    ['course naming a learner', () => `courseId=${courseId}&userId=${OTHER}`],
    ['track naming a learner', () => `trackId=${trackId}&userId=${OTHER}`],
    ['slug', () => 'slug=scoped'],
    ['limits', () => 'limits=1'],
    ['workspace', () => 'workspace=1'],
    ['records', () => `courseId=${courseId}&records=1`],
  ])('%s answers 401', async (_name, q) => {
    const res = await R.GET(bare(q()))
    expect(res.status).toBe(401)
  })
})

describe('a learner', () => {
  it('may read its own lifecycle', async () => {
    const res = await R.GET(asLearner(`courseId=${courseId}&userId=learner-1`))
    expect(res.status).toBe(200)
  })

  it('is refused when it names another learner', async () => {
    const res = await R.GET(asLearner(`courseId=${courseId}&userId=${OTHER}`))
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).toContain('actor_mismatch')
  })

  it('is refused on a track that names another learner', async () => {
    const res = await R.GET(asLearner(`trackId=${trackId}&userId=${OTHER}`))
    expect(res.status).toBe(403)
  })
})

describe('course staff', () => {
  it('reads another learner and gets that learner’s data', async () => {
    const res = await R.GET(asOwner(`courseId=${courseId}&userId=${OTHER}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { learner?: { extensionWins: boolean } }
    expect(body.learner?.extensionWins).toBe(true)
    // A learner with no extension gets a different answer, so the id really flows.
    const other = (await (
      await R.GET(asOwner(`courseId=${courseId}&userId=learner-3`))
    ).json()) as {
      learner?: { extensionWins: boolean }
    }
    expect(other.learner?.extensionWins).toBe(false)
  })

  it('reads the lifecycle with no learner named, and gets no learner block', async () => {
    const res = await R.GET(asOwner(`courseId=${courseId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body.learner).toBeUndefined()
  })

  it('still reads the management branches', async () => {
    for (const q of ['limits=1', 'workspace=1', `courseId=${courseId}&records=1`]) {
      const res = await R.GET(asOwner(q))
      expect(res.status, q).toBe(200)
    }
  })
})
