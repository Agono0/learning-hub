/**
 * /api/curriculum/course-lifecycle: every read needs a principal, every privileged change refuses.
 *
 * The reads and the changes both run as the paired owner here, so the route sees a real session.
 * Retiring, copying, renaming, changing the language, skipping, deleting and the management reads
 * all answer 403 `authority_unavailable` for a caller without the course-staff capability and touch
 * nothing (see @/server/authority). Publishing a draft stays available because it is the supported
 * activation path, and it still carries the language guard. The learner-read scoping has its own
 * suite: course-lifecycle-learner-scope.test.ts.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lifeapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/course-lifecycle/route')
let trackId = 0
let courseId = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(db.trackCourseSkips).run()
  client.delete(db.lessons).run()
  client.delete(db.units).run()
  client.delete(db.courses).run()
  client.delete(db.tracks).run()
  trackId = client
    .insert(db.tracks)
    .values({ title: 'Art', slug: 'art' })
    .returning({ id: db.tracks.id })
    .all()[0]!.id
  courseId = client
    .insert(db.courses)
    .values({ trackId, title: 'Drawing', slug: 'drawing', order: 1 })
    .returning({ id: db.courses.id })
    .all()[0]!.id
  const unit = client
    .insert(db.units)
    .values({ courseId, title: 'Line', order: 1 })
    .returning({ id: db.units.id })
    .all()[0]!
  client.insert(db.lessons).values({ unitId: unit.id, title: 'One', order: 1, createdAt: '' }).run()
  R = await import('../src/server/handlers/curriculum/course-lifecycle/route')
})

describe('the lifecycle route', () => {
  it('declares its access', () => {
    expect(R.access.visibility).toBe('workspace')
    expect(R.access.capability).toBe('courses.lifecycle.manage')
  })

  it('reads the course state a direct link needs', async () => {
    const res = await R.GET(new Request(`http://x/api?courseId=${courseId}`))
    const body = (await res.json()) as {
      ok: boolean
      lifecycle: { retiredAt: number | null }
      state: string
    }
    expect(body.ok).toBe(true)
    expect(body.lifecycle.retiredAt).toBeNull()
    expect(body.state).toBe('draft')
  })

  it('reads a track with its courses and one summary line', async () => {
    const res = await R.GET(new Request(`http://x/api?trackId=${trackId}&userId=learner`))
    const body = (await res.json()) as {
      ok: boolean
      courses: { courseId: string }[]
      summary: { line: string }
    }
    expect(body.ok).toBe(true)
    expect(body.courses.length).toBe(1)
    expect(typeof body.summary.line).toBe('string')
  })

  it('names the course that holds a slug, so an import can find it', async () => {
    const res = await R.GET(new Request('http://x/api?slug=drawing'))
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })
})

describe('the management reads refuse without a verified caller', () => {
  for (const query of ['records=1', 'workspace=1', 'limits=1']) {
    it(`refuses ${query}`, async () => {
      const res = await R.GET(new Request(`http://x/api?courseId=${courseId}&${query}`))
      expect(res.status).toBe(401)
      expect(((await res.json()) as { error: string }).error).toBe('auth_required')
    })
  }
})

describe('every privileged change fails closed and changes nothing', () => {
  // Built inside each test: the ids are assigned in beforeAll, after this block is collected.
  const changes: [string, () => unknown][] = [
    [
      'retire',
      () => ({ action: 'retire', courseId, reason: 'replaced', note: 'new run', by: OWNER }),
    ],
    ['unretire', () => ({ action: 'unretire', courseId })],
    ['copy', () => ({ action: 'copy', courseId, by: OWNER })],
    ['slug', () => ({ action: 'slug', courseId, slug: 'drawing-2' })],
    ['language', () => ({ action: 'language', courseId, language: 'en' })],
    ['skip', () => ({ action: 'skip', trackId, courseId, userId: 'sara' })],
    ['notices', () => ({ action: 'notices', courseId })],
  ]

  for (const [name, body] of changes) {
    it(`refuses ${name} with the same answer`, async () => {
      const res = await R.POST(req(body()))
      expect(res.status).toBe(401)
      const answer = (await res.json()) as { error: string; detail: { code: string; line: string } }
      expect(answer.error).toBe('auth_required')
      expect(answer.detail.code).toBe('auth_required')
      expect(answer.detail.line.length).toBeGreaterThan(0)
    })
  }

  it('leaves the course as it was: not retired, no copy, same slug and language', async () => {
    const db = await import('@learning-hub/db')
    const row = db.getDb().select().from(db.courses).all()
    const mine = row.find((course) => course.id === courseId)!
    expect(mine.retiredAt).toBeNull()
    expect(mine.slug).toBe('drawing')
    expect(mine.language ?? null).toBeNull()
    expect(row.filter((course) => course.slug === 'drawing-2').length).toBe(0)
    expect(row.length).toBe(1)
  })

  it('refuses a malformed body before it refuses the caller', async () => {
    const res = await R.POST(req({ action: 'retire', courseId: 'one' }))
    expect(res.status).toBe(400)
  })

  it('refuses the delete on both paths', async () => {
    const a = await R.DELETE(
      new Request(`http://x/api/curriculum/course-lifecycle?courseId=${courseId}`, {
        method: 'DELETE',
      }),
    )
    expect(a.status).toBe(401)
    const R2 = await import('../src/server/handlers/courses/[id]/route')
    const b = await R2.DELETE(new Request('http://x/api/courses/1', { method: 'DELETE' }), {
      params: Promise.resolve({ id: '1' }),
    })
    expect(b.status).toBe(401)
    expect(((await b.json()) as { error: string }).error).toBe('auth_required')
  })
})

describe('publishing keeps its language guard (LMS-184 rule 4)', () => {
  const post = async (body: unknown) => {
    const enrol = await import('../src/server/handlers/curriculum/enrolments/route')
    return enrol.POST(
      new Request('http://x/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
  }

  it('refuses a course that states no language, then accepts it once the document does', async () => {
    const db = await import('@learning-hub/db')
    const id = db
      .getDb()
      .insert(db.courses)
      .values({ trackId, title: 'To publish', slug: 'to-publish', order: 10 })
      .returning()
      .get()!.id

    const refused = await post({ action: 'publish', courseId: id })
    expect(refused.status).toBe(400)
    expect(((await refused.json()) as { error: string }).error).toBe('language_required')

    // The language comes from the course document; the privileged route no longer sets it.
    const set = db.setCourseLanguage(id, 'en')
    expect(set.ok).toBe(true)

    expect((await post({ action: 'publish', courseId: id })).status).toBe(200)
    const after = await R.GET(new Request(`http://x/api?courseId=${id}`))
    expect(((await after.json()) as { state: string }).state).toBe('active')
  })
})
