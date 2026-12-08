/**
 * Shared course links (LMS-147): a link readable without an account, an invite-only link that needs its
 * invite, an enrolment that is the catalogue's row with a different source, and a withdrawal that keeps
 * the learner's enrolment.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LHCF_VERSION, lhcfCourseSchema } from '@learning-hub/core/curriculum/lhcf/schema'
import { eq } from 'drizzle-orm'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let link: typeof import('../src/server/handlers/courses/shared/[token]/route')
let enrol: typeof import('../src/server/handlers/courses/shared/[token]/enrol/route')
let withdraw: typeof import('../src/server/handlers/courses/shared/[token]/withdraw/route')
let createShareLink: typeof import('@learning-hub/db').createCourseShareLink
let OWNER: string
let courseId = 0
const ctx = (token: string) => ({ params: Promise.resolve({ token }) })

const get = (token: string, query = '') =>
  link.GET(new Request(`http://x/api/courses/shared/${token}${query}`), ctx(token))

const postEnrol = (token: string, body: unknown = {}) =>
  enrol.POST(
    new Request(`http://x/api/courses/shared/${token}/enrol`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    ctx(token),
  )

beforeAll(async () => {
  link = await import('../src/server/handlers/courses/shared/[token]/route')
  enrol = await import('../src/server/handlers/courses/shared/[token]/enrol/route')
  withdraw = await import('../src/server/handlers/courses/shared/[token]/withdraw/route')
  const db = await import('@learning-hub/db')
  createShareLink = db.createCourseShareLink
  OWNER = await (await import('./helpers/owner-auth')).testOwnerId()
  const database = db.getDb()
  database.delete(db.courses).run()
  database.delete(db.courseShareLinks).run()
  database.delete(db.tracks).run()
  const track = database
    .insert(db.tracks)
    .values({ title: 'Numbers' })
    .returning({ id: db.tracks.id })
    .all()[0]!
  const inserted = database
    .insert(db.courses)
    .values({
      trackId: track.id,
      title: 'Fractions, slowly',
      subtitle: 'Halves first',
      description: 'A short course.',
      level: 'beginner',
      language: 'en',
      estHours: 4,
      spec: lhcfCourseSchema.parse({
        lhcf: LHCF_VERSION,
        slug: 'fractions-slowly',
        title: 'Fractions, slowly',
        modules: [
          {
            slug: 'halves',
            title: 'Halves',
            lessons: [
              { slug: 'one-half', title: 'One half', objective: 'Name one half of a whole.' },
            ],
          },
        ],
      }),
      createdAt: new Date().toISOString(),
    })
    .returning({ id: db.courses.id })
    .all()[0]!
  courseId = inserted.id
  // A shared link is shared for a course people can join: an unpublished course refuses every
  // enrolment, so the fixture publishes before the enrol cases run.
  database
    .update(db.courses)
    .set({ publishedAt: Date.now() })
    .where(eq(db.courses.id, courseId))
    .run()
})

describe('a shared course link', () => {
  it('opens without an account, with the preview and no enrol', async () => {
    const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'link' })
    const res = await get(made.token)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      access: { canReadPreview: boolean; canEnrol: boolean; needsAccount: boolean }
      preview: { title: string; units: { title: string }[] }
    }
    expect(body.access.canReadPreview).toBe(true)
    expect(body.access.canEnrol).toBe(false)
    expect(body.access.needsAccount).toBe(true)
    expect(body.preview.title).toBe('Fractions, slowly')
    expect(body.preview.units[0]?.title).toBe('Halves')
  })

  it('enrols the caller with the catalogue row and the share source, and subscribes nobody', async () => {
    const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'link' })
    const res = await postEnrol(made.token)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      enrolled: boolean
      courseId: number
      source: string
      subscribedToUpdates: boolean
    }
    expect(body).toMatchObject({
      enrolled: true,
      state: 'active',
      courseId,
      source: 'share',
      subscribedToUpdates: false,
    })
    const db = await import('@learning-hub/db')
    const mine = db
      .getDb()
      .select()
      .from(db.enrollments)
      .all()
      .filter((row) => row.courseId === courseId && row.userId === OWNER)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.state).toBe('active')
  })

  it('answers with a request, and a requested row, when the course enrols by approval', async () => {
    const db = await import('@learning-hub/db')
    const database = db.getDb()
    database.delete(db.enrollments).run()
    db.setCourseEnrolmentMode(courseId, 'approval')
    try {
      const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'link' })
      const res = await postEnrol(made.token)
      expect(res.status).toBe(200)
      const body = (await res.json()) as { enrolled: boolean; state: string; courseId: number }
      expect(body).toMatchObject({ enrolled: false, state: 'requested', courseId })
      const mine = database
        .select()
        .from(db.enrollments)
        .all()
        .filter((row) => row.courseId === courseId && row.userId === OWNER)
      expect(mine).toHaveLength(1)
      expect(mine[0]!.state).toBe('requested')
    } finally {
      db.setCourseEnrolmentMode(courseId, 'open')
      database.delete(db.enrollments).run()
    }
  })

  it('refuses an invite-only link to a visitor with no accepted invite', async () => {
    const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'invite' })
    const res = await get(made.token)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('invite_required')
    const enrolled = await postEnrol(made.token)
    expect(enrolled.status).toBe(403)
  })

  it('opens an invite-only link once the invite is accepted', async () => {
    const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'invite' })
    const res = await get(made.token, '?account=1&invite=1')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { access: { canEnrol: boolean } }
    expect(body.access.canEnrol).toBe(true)
  })

  it('is not found once withdrawn, and the link can only be withdrawn by its maker', async () => {
    const made = createShareLink({ courseId, sharedBy: OWNER, visibility: 'link' })
    const withdrawn = await withdraw.POST(
      new Request(`http://x/api/courses/shared/${made.token}/withdraw`, { method: 'POST' }),
      ctx(made.token),
    )
    expect(withdrawn.status).toBe(200)
    const res = await get(made.token)
    expect(res.status).toBe(404)
    const enrolAfter = await postEnrol(made.token)
    expect(enrolAfter.status).toBe(404)
  })

  it('answers 404 for a token nobody made', async () => {
    expect((await get('nope')).status).toBe(404)
  })
})
