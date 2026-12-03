/** PATCH the slug: read-only once published, refused with learners, duplicate named (LMS-164). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-slugapi-')), 's.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/courses/[id]/slug/route')
let db: typeof import('@learning-hub/db')
let trackId = 0

const patch = async (id: number, slug: string) =>
  R.PATCH(
    new Request(`http://x/api/curriculum/courses/${id}/slug`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug }),
    }),
    { params: Promise.resolve({ id: String(id) }) },
  )

const mkCourse = (values: Record<string, unknown>) =>
  db
    .getDb()
    .insert(db.courses)
    .values({ trackId, title: 'Course', ...values } as never)
    .returning({ id: db.courses.id })
    .all()[0]!.id

beforeAll(async () => {
  db = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(db.enrollments).run()
  client.delete(db.courses).run()
  client.delete(db.tracks).run()
  trackId = client
    .insert(db.tracks)
    .values({ title: 'Foundations' })
    .returning({ id: db.tracks.id })
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/courses/[id]/slug/route')
})

describe('a draft with no learners', () => {
  it('may take a new slug, and the change is reported', async () => {
    const id = mkCourse({ title: 'Draft', order: 1 })
    const res = await patch(id, 'Brand-New')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ slug: 'brand-new', changed: true })
  })

  it('says nothing changed when the slug is already the one asked for', async () => {
    const id = mkCourse({ title: 'Same', slug: 'same-slug', order: 2 })
    const res = await patch(id, 'same-slug')
    // An unchanged slug is not a change, so the read-only rule has nothing to refuse: the answer is
    // that nothing happened, rather than an error about a rule nobody tried to break.
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ slug: 'same-slug', changed: false })
  })
})

describe('the refusals', () => {
  it('refuses a duplicate and names the course that holds it', async () => {
    const taken = mkCourse({ title: 'Taken', slug: 'taken-slug', order: 3 })
    const id = mkCourse({ title: 'Wants it', order: 4 })
    const res = await patch(id, 'taken-slug')
    expect(res.status).toBe(409)
    const body = (await res.json()) as { error: string; detail: { existingCourseId: number } }
    expect(body.error).toBe('duplicate')
    expect(body.detail.existingCourseId).toBe(taken)
  })

  it('refuses a published course, whose slug is read-only', async () => {
    const id = mkCourse({ title: 'Published', slug: 'published-slug', order: 5 })
    const res = await patch(id, 'another-slug')
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('published_read_only')
  })

  it('refuses a course with learners even when it has no slug', async () => {
    const id = mkCourse({ title: 'With learners', order: 6 })
    db.getDb().insert(db.enrollments).values({ courseId: id, userId: 'L1', state: 'active' }).run()
    const res = await patch(id, 'has-learners')
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('has_learners')
  })

  it('refuses a reserved path and a malformed slug', async () => {
    const id = mkCourse({ title: 'Reserved', order: 7 })
    expect(((await (await patch(id, 'courses')).json()) as { error: string }).error).toBe(
      'reserved',
    )
    expect(((await (await patch(id, 'not a slug')).json()) as { error: string }).error).toBe(
      'bad_characters',
    )
  })

  it('returns not-found for a course that does not exist', async () => {
    expect((await patch(99999, 'any-slug')).status).toBe(404)
  })
})
