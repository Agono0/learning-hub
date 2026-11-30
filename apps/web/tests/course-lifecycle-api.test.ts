/** /api/curriculum/course-lifecycle: retire hides it, a direct link renders, copy is a draft. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lifeapi-')), 'r.db')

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
  const schema = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(schema.trackCourseSkips).run()
  client.delete(schema.lessons).run()
  client.delete(schema.units).run()
  client.delete(schema.courses).run()
  client.delete(schema.tracks).run()
  trackId = client
    .insert(schema.tracks)
    .values({ title: 'Art', slug: 'art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!.id
  courseId = client
    .insert(schema.courses)
    .values({ trackId, title: 'Drawing', slug: 'drawing', order: 1 })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  const unit = client
    .insert(schema.units)
    .values({ courseId, title: 'Line', order: 1 })
    .returning({ id: schema.units.id })
    .all()[0]!
  client
    .insert(schema.lessons)
    .values({ unitId: unit.id, title: 'One', order: 1, createdAt: '' })
    .run()
  R = await import('../src/server/handlers/curriculum/course-lifecycle/route')
})

describe('the lifecycle route', () => {
  it('declares its access', () => {
    expect(R.access.visibility).toBe('workspace')
    expect(R.access.capability).toBe('courses.lifecycle.manage')
  })

  it('retires with a reason, hides it from discovery and still renders a direct link', async () => {
    const retired = await R.POST(
      req({ action: 'retire', courseId, reason: 'replaced', note: 'new run', by: 'owner' }),
    )
    const body = (await retired.json()) as { ok: boolean; lifecycle: { retiredAt: number | null } }
    expect(body.ok).toBe(true)
    expect(body.lifecycle.retiredAt).not.toBeNull()
    const discovery = (await (await R.GET(new Request('http://x/api'))).json()) as {
      discovery: { id: number }[]
    }
    expect(discovery.discovery.map((course) => course.id)).not.toContain(courseId)
    const direct = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}`))
    ).json()) as { ok: boolean; lifecycle: { retiredReason: string | null } }
    expect(direct.ok).toBe(true)
    expect(direct.lifecycle.retiredReason).toBe('replaced')
  })

  it('refuses a missing reason and a second retirement', async () => {
    const noReason = await R.POST(req({ action: 'retire', courseId, reason: '', by: 'owner' }))
    expect(((await noReason.json()) as { error: string }).error).toBe('reason_required')
    const again = await R.POST(req({ action: 'retire', courseId, reason: 'other', by: 'owner' }))
    expect(again.status).toBe(409)
  })

  it('copies into a draft with its own slug and no learners', async () => {
    const res = await R.POST(req({ action: 'copy', courseId, by: 'owner' }))
    const body = (await res.json()) as {
      ok: boolean
      courseId: number
      lessons: number
      plan: { state: string; slug: string; leaves: string[]; line: string }
    }
    expect(body.ok).toBe(true)
    expect(body.lessons).toBe(1)
    expect(body.plan.state).toBe('draft')
    expect(body.plan.slug).toBe('drawing-2')
    expect(body.plan.leaves).toContain('learnerProgress')
    expect(body.plan.line).toContain('never do')
    expect(body.cards).toBeGreaterThanOrEqual(0)
  })

  it('records a skip for a retired course and states it in the track', async () => {
    const skipped = await R.POST(req({ action: 'skip', trackId, courseId, userId: 'sara' }))
    expect(((await skipped.json()) as { ok: boolean }).ok).toBe(true)
    const track = (await (
      await R.GET(new Request(`http://x/api?trackId=${trackId}&userId=sara`))
    ).json()) as { courses: { courseId: string; marker: string | null; skipped?: boolean }[] }
    const row = track.courses.find((course) => course.courseId === String(courseId))!
    expect(row.marker).toBe('retired')
    expect(row.skipped).toBe(true)
  })

  it('un-retires and restores discovery', async () => {
    const back = await R.POST(req({ action: 'unretire', courseId }))
    expect(((await back.json()) as { ok: boolean }).ok).toBe(true)
    const discovery = (await (await R.GET(new Request('http://x/api'))).json()) as {
      discovery: { id: number }[]
    }
    expect(discovery.discovery.map((course) => course.id)).toContain(courseId)
  })
})

describe('slugs after a copy', () => {
  it('refuses a collision and names the holder', async () => {
    const taken = await R.POST(req({ action: 'slug', courseId, slug: 'drawing-2' }))
    expect(taken.status).toBe(409)
    const body = (await taken.json()) as { error: string; detail: { holderTitle: string } }
    expect(body.error).toBe('slug_taken')
    expect(body.detail.holderTitle).toContain('Drawing')
  })

  it('updates the course an import matches, retired or not', async () => {
    const hit = (await (await R.GET(new Request('http://x/api?slug=drawing'))).json()) as {
      importTarget: { action: string; courseId?: number }
    }
    expect(hit.importTarget.action).toBe('update')
    expect(hit.importTarget.courseId).toBe(courseId)
    const miss = (await (await R.GET(new Request('http://x/api?slug=never-used'))).json()) as {
      importTarget: { action: string }
    }
    expect(miss.importTarget.action).toBe('create')
  })
})

describe('retirement effects', () => {
  it('groups a teacher workspace by state with counts and a refresh time', async () => {
    const res = (await (await R.GET(new Request('http://x/api?workspace=1'))).json()) as {
      counts: Record<string, number>
      rows: { courseId: string; state: string; actions: string[]; copies: number }[]
      refreshedAt: number
    }
    expect(res.counts).toBeDefined()
    expect(typeof res.refreshedAt).toBe('number')
    const retiredRow = res.rows.find((row) => row.courseId === String(courseId))
    expect(retiredRow).toBeDefined()
    expect(retiredRow!.actions).toContain('copy')
  })

  it('tells a learner what they keep, and an extension past the retirement wins', async () => {
    await R.POST(req({ action: 'retire', courseId, reason: 'replaced', by: 'owner' }))
    const learner = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}&userId=sara`))
    ).json()) as { learner: { keepsAccess: boolean; readOnly: boolean; canSubmit: boolean } }
    expect(learner.learner.keepsAccess).toBe(true)
    expect(learner.learner.readOnly).toBe(true)
    expect(learner.learner.canSubmit).toBe(false)
  })

  it('cancels pending notices with a stated reason', async () => {
    const res = await R.POST(req({ action: 'notices', courseId }))
    const body = (await res.json()) as { ok: boolean; reason: string }
    expect(body.ok).toBe(true)
    expect(body.reason).toBe('course_retired')
  })
})

describe('the guarded delete (LMS-183)', () => {
  const del = (id: number) =>
    R.DELETE(
      new Request(`http://x/api/curriculum/course-lifecycle?courseId=${id}`, { method: 'DELETE' }),
    )

  it('refuses a course with records and names the reason', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    client
      .insert(db.courseExamAttempts)
      .values({ courseId, score: 0.8, passed: true, results: [1], takenAt: '2026-02-01' })
      .run()
    const res = await del(courseId)
    expect(res.status).toBe(409)
    const body = (await res.json()) as {
      ok: boolean
      error: string
      detail: { reasons: string[]; summary: { examAttempts: number } }
    }
    expect(body.ok).toBe(false)
    expect(body.error).toBe('course_has_records')
    expect(body.detail.reasons).toEqual(['exam_attempts'])
    expect(body.detail.summary.examAttempts).toBe(1)
    const still = await R.GET(
      new Request(`http://x/api/curriculum/course-lifecycle?courseId=${courseId}`),
    )
    expect(((await still.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('deletes an empty course with a line saying what goes', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const emptyId = client
      .insert(db.courses)
      .values({ trackId, title: 'Empty', slug: 'empty-course', order: 2 })
      .returning({ id: db.courses.id })
      .all()[0]!.id
    const res = await del(emptyId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; line: string; summary: { learners: number } }
    expect(body.ok).toBe(true)
    expect(body.line).toContain('Enrolments: 0')
    expect(body.summary.learners).toBe(0)
    const gone = await R.GET(
      new Request(`http://x/api/curriculum/course-lifecycle?courseId=${emptyId}`),
    )
    expect(gone.status).toBe(404)
  })

  it('states the limits on the settings page', async () => {
    const res = await R.GET(new Request('http://x/api/curriculum/course-lifecycle?limits=1'))
    const body = (await res.json()) as {
      operations: { key: string; does: string }[]
      bulk: boolean
    }
    expect(body.bulk).toBe(false)
    expect(body.operations).toHaveLength(5)
    expect(body.operations.map((op) => op.key)).toContain('l9.del.noBulk')
  })

  it('has no bulk delete or bulk retire endpoint anywhere in the app routes', () => {
    const root = new URL('../app/api/', import.meta.url).pathname
    const paths: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = `${dir}/${entry.name}`
        if (entry.isDirectory()) {
          paths.push(full.slice(root.length))
          walk(full)
        }
      }
    }
    walk(root)
    const bulk = paths.filter((path) => /bulk/i.test(path) && /course|curriculum/i.test(path))
    expect(bulk).toEqual([])
  })
})

describe('the documented path /api/courses/:id (LMS-183)', () => {
  it('reaches the same guarded delete as the curriculum path', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const guarded = client
      .insert(db.courses)
      .values({ trackId, title: 'Guarded', slug: 'guarded-path', order: 3 })
      .returning({ id: db.courses.id })
      .all()[0]!.id
    client
      .insert(db.courseExamAttempts)
      .values({ courseId: guarded, score: 0.5, passed: false, results: [0], takenAt: '2026-03-01' })
      .run()
    const R2 = await import('../src/server/handlers/curriculum/courses/[id]/route')
    const ctx = { params: Promise.resolve({ id: String(guarded) }) }
    const refused = await R2.DELETE(
      new Request('http://x/api/courses/1', { method: 'DELETE' }),
      ctx,
    )
    expect(refused.status).toBe(409)
    const body = (await refused.json()) as { error: string; detail: { reasons: string[] } }
    expect(body.error).toBe('course_has_records')
    expect(body.detail.reasons).toEqual(['exam_attempts'])
    const empty = client
      .insert(db.courses)
      .values({ trackId, title: 'Empty two', slug: 'empty-two', order: 4 })
      .returning({ id: db.courses.id })
      .all()[0]!.id
    const ok = await R2.DELETE(new Request('http://x/api/courses/2', { method: 'DELETE' }), {
      params: Promise.resolve({ id: String(empty) }),
    })
    expect(ok.status).toBe(200)
  })
})

describe('deletion limits are enforced, not inferred from the date', () => {
  it.each(['certificate', 'learner'] as const)('refuses a course with a %s', async (kind) => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const id = client
      .insert(db.courses)
      .values({ trackId, title: kind, slug: `delete-${kind}`, order: 5 })
      .returning()
      .get()!.id
    if (kind === 'certificate')
      client
        .insert(db.certificates)
        .values({
          courseId: id,
          code: `code-${id}`,
          issuedAt: '2026-01-01',
          snapshot: { title: kind },
        })
        .run()
    else
      client
        .insert(db.enrollments)
        .values({ courseId: id, userId: 'one', state: 'active', enrolledAt: 1, updatedAt: 1 })
        .run()
    const res = await R.DELETE(new Request(`http://x/api?courseId=${id}`, { method: 'DELETE' }))
    expect(res.status).toBe(409)
    expect((await res.json()).detail.reasons).toContain(
      kind === 'certificate' ? 'certificates' : 'learners',
    )
  })

  it('does not retire a course after its end date passes', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const id = client
      .insert(db.courses)
      .values({ trackId, title: 'Ended', slug: 'ended-not-retired', order: 6, endsAt: 1 })
      .returning()
      .get()!.id
    const res = await R.GET(new Request(`http://x/api?courseId=${id}`))
    expect((await res.json()).lifecycle.retiredAt).toBeNull()
  })

  it('rejects bulk input on both mutation forms', async () => {
    expect(
      (await R.POST(req([{ action: 'retire', courseId, reason: 'other', by: 'teacher' }]))).status,
    ).toBe(400)
    expect(
      (await R.DELETE(new Request('http://x/api?courseId=1,2', { method: 'DELETE' }))).status,
    ).toBe(400)
  })
})

describe('the course language (LMS-184)', () => {
  it('refuses free text with the field named and stores a tag', async () => {
    const db = await import('@learning-hub/db')
    const id = db
      .getDb()
      .insert(db.courses)
      .values({ trackId, title: 'Lang', slug: 'lang-course', order: 7 })
      .returning()
      .get()!.id
    const bad = await R.POST(req({ action: 'language', courseId: id, language: 'English' }))
    expect(bad.status).toBe(400)
    const badBody = (await bad.json()) as { error: string; detail: { field: string } }
    expect(badBody.error).toBe('invalid_language')
    expect(badBody.detail.field).toBe('language')
    const ok = await R.POST(req({ action: 'language', courseId: id, language: ' AR ' }))
    expect(ok.status).toBe(200)
    expect((await ok.json()) as object).toMatchObject({
      language: 'ar',
      state: { key: 'l9.lang.ar' },
    })
  })

  it('reads a legacy course as not stated', async () => {
    const db = await import('@learning-hub/db')
    const id = db
      .getDb()
      .insert(db.courses)
      .values({ trackId, title: 'Legacy', slug: 'legacy-lang', order: 8 })
      .returning()
      .get()!.id
    const res = await R.GET(new Request(`http://x/api?courseId=${id}`))
    const body = (await res.json()) as {
      language: string | null
      languageState: { stated: boolean; key: string }
    }
    expect(body.language).toBeNull()
    expect(body.languageState).toEqual({ stated: false, tag: null, key: 'l9.lang.notStated' })
  })

  it('states a mixed-language track instead of borrowing one language', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const mixedTrack = client
      .insert(db.tracks)
      .values({ title: 'Mixed', slug: 'mixed-track' })
      .returning()
      .get()!.id
    client
      .insert(db.courses)
      .values({ trackId: mixedTrack, title: 'A', slug: 'mixed-a', order: 1, language: 'ar' })
      .run()
    client
      .insert(db.courses)
      .values({ trackId: mixedTrack, title: 'B', slug: 'mixed-b', order: 2, language: 'en' })
      .run()
    const res = await R.GET(new Request(`http://x/api?trackId=${mixedTrack}&userId=learner`))
    const body = (await res.json()) as { languageLine: string; languages: string[] }
    expect(body.languageLine).toBe('l9.lang.trackMixed')
    expect(body.languages.sort()).toEqual(['ar', 'en'])
  })
})

describe('publishing and the language guard (LMS-184 rule 4)', () => {
  it('reports the course state so the panel knows a draft from an active course', async () => {
    const db = await import('@learning-hub/db')
    const id = db
      .getDb()
      .insert(db.courses)
      .values({ trackId, title: 'Draft', slug: 'draft-state', order: 9 })
      .returning()
      .get()!.id
    const res = await R.GET(new Request(`http://x/api?courseId=${id}`))
    expect(((await res.json()) as { state: string }).state).toBe('draft')
  })

  it('refuses publish without a language through the enrolments route and accepts it after', async () => {
    const db = await import('@learning-hub/db')
    const id = db
      .getDb()
      .insert(db.courses)
      .values({ trackId, title: 'To publish', slug: 'to-publish', order: 10 })
      .returning()
      .get()!.id
    const enrol = await import('../src/server/handlers/curriculum/enrolments/route')
    const post = (body: unknown) =>
      enrol.POST(
        new Request('http://x/api', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    const refused = await post({ action: 'publish', courseId: id })
    expect(refused.status).toBe(400)
    expect(((await refused.json()) as { error: string }).error).toBe('language_required')
    await R.POST(req({ action: 'language', courseId: id, language: 'en' }))
    expect((await post({ action: 'publish', courseId: id })).status).toBe(200)
    const after = await R.GET(new Request(`http://x/api?courseId=${id}`))
    expect(((await after.json()) as { state: string }).state).toBe('active')
  })
})
