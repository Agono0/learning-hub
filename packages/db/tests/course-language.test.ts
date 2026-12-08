/** Setting and reading a course language on a migrated database (LMS-184). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lang-')), 'r.db')
let life: typeof import('../src/repos/lifecycle')
let learning: typeof import('../src/repos/learning')
let client: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')
let trackId = 0
beforeAll(async () => {
  const core = await import('../src/index')
  client = core.getDb()
  schema = await import('../src/schema')
  life = await import('../src/repos/lifecycle')
  learning = await import('../src/repos/learning')
  trackId = client.insert(schema.tracks).values({ title: 'Lang', slug: 'lang' }).returning().get()!
    .id
})
const make = (slug: string) =>
  client.insert(schema.courses).values({ trackId, title: slug, slug, order: 1 }).returning().get()!
    .id
describe('course language', () => {
  it('starts unstated, takes a tag and refuses free text', () => {
    const id = make('legacy')
    expect(life.courseLanguage(id)).toBeNull()
    expect(life.setCourseLanguage(id, 'English')).toMatchObject({
      ok: false,
      code: 'invalid_language',
      field: 'language',
    })
    expect(life.setCourseLanguage(id, 'AR')).toMatchObject({
      ok: true,
      language: 'ar',
      notice: null,
    })
    expect(life.courseLanguage(id)).toBe('ar')
  })
  it('notices a change once learners are enrolled', () => {
    const id = make('enrolled-lang')
    client
      .insert(schema.enrollments)
      .values({ courseId: id, userId: 'learner', state: 'active' } as never)
      .run()
    // An unstated course becoming stated is a change learners see too.
    expect(life.setCourseLanguage(id, 'en')).toMatchObject({
      ok: true,
      notice: 'l9.lang.changeNotice',
    })
    expect(life.setCourseLanguage(id, 'en')).toMatchObject({
      ok: true,
      notice: null,
      changed: false,
    })
    expect(life.setCourseLanguage(id, 'fr')).toMatchObject({
      ok: true,
      notice: 'l9.lang.changeNotice',
    })
  })
  it('reports the language in the catalogue and the track list', () => {
    const id = make('catalog-lang')
    life.setCourseLanguage(id, 'es')
    expect(
      learning.listCourses({ workspaceId: null }, 'me').find((c) => c.id === id)?.language,
    ).toBe('es')
    expect(life.trackLanguages(trackId)).toContain('es')
    const other = client
      .insert(schema.tracks)
      .values({ title: 'Other', slug: 'other-track' })
      .returning()
      .get()!.id
    const unstated = client
      .insert(schema.courses)
      .values({ trackId: other, title: 'Unstated', slug: 'unstated', order: 1 })
      .returning()
      .get()!.id
    expect(unstated).toBeGreaterThan(0)
    expect(life.trackLanguages(other)).toEqual([''])
  })
  it('reports a missing course rather than inventing one', () => {
    expect(life.setCourseLanguage(999999, 'en')).toMatchObject({
      ok: false,
      code: 'course_not_found',
    })
    expect(life.courseLanguage(999999)).toBeUndefined()
  })
})

describe('publishing needs a stated language', () => {
  it('refuses a course with no language, naming the field, and publishes once it has one', async () => {
    const { publishCourse } = await import('../src/repos/enrollments')
    const id = make('publish-guard')
    expect(publishCourse(id, 1000)).toMatchObject({
      ok: false,
      code: 'language_required',
      field: 'language',
    })
    life.setCourseLanguage(id, 'ar')
    expect(publishCourse(id, 1000)).toMatchObject({ ok: true, publishedAt: 1000 })
    expect(publishCourse(999999, 1000)).toMatchObject({ ok: false, code: 'unknown_course' })
  })

  it('carries the language into a copy so a same-language copy can publish', () => {
    const id = make('copy-source')
    life.setCourseLanguage(id, 'es')
    const copy = life.copyCourse({ workspaceId: null }, id, { by: 'teacher' })
    expect(copy).toMatchObject({ ok: true })
    const copyId = Number((copy as { courseId: number }).courseId)
    expect(life.courseLanguage(copyId)).toBe('es')
  })
})
