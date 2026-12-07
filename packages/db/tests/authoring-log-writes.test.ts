/** The change log's write paths (LMS-167 rule 8): a publish writes one row, a refusal none. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { lhcfCourseSchema } from '@learning-hub/core/curriculum/lhcf/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-logw-')), 'r.db')
let client: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')
let R: typeof import('../src/repos/enrollments')
let L: typeof import('../src/repos/authoring-log')
let life: typeof import('../src/repos/lifecycle')
let cur: typeof import('../src/repos/curriculum')
let trackId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  client = core.getDb()
  schema = await import('../src/schema')
  R = await import('../src/repos/enrollments')
  L = await import('../src/repos/authoring-log')
  life = await import('../src/repos/lifecycle')
  cur = await import('../src/repos/curriculum')
  trackId = client.insert(schema.tracks).values({ title: 'LogW', slug: 'logw' }).returning().get()!
    .id
})

const make = (slug: string, language: string | null = 'en') =>
  client
    .insert(schema.courses)
    .values({ trackId, title: slug, slug, order: 1, language })
    .returning()
    .get()!.id

describe('what writes a log row', () => {
  it('writes exactly one row for a successful publish', () => {
    const id = make('pub-ok')
    expect(R.publishCourse(id, 1000, undefined, 'ann').ok).toBe(true)
    const rows = L.listAuthoringLog(id)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ action: 'published', actorId: 'ann' })
  })

  it('writes no row when the publish is refused', () => {
    const id = make('pub-refused', null)
    expect(R.publishCourse(id, 1000, undefined, 'ann')).toMatchObject({
      ok: false,
      code: 'language_required',
    })
    expect(L.listAuthoringLog(id)).toEqual([])
  })

  it('writes one row for a retire and one for bringing it back', () => {
    const id = make('retire-me')
    expect(life.retireCourse(id, { reason: 'replaced', by: 'sam', now: 1000 }).ok).toBe(true)
    expect(life.unretireCourse(id, undefined, 'sam').ok).toBe(true)
    const rows = L.listAuthoringLog(id)
    expect(rows.map((r) => r.action)).toEqual(['retired', 'unretired'])
    expect(rows.every((r) => r.actorId === 'sam')).toBe(true)
  })

  it('writes one row for an import, marked created or updated', () => {
    const doc = {
      lhcf: 1 as const,
      slug: 'imported-log',
      title: 'Imported',
      tags: [],
      outcomes: [],
      prerequisites: [],
      requiresCourses: [],
      skills: [],
      modules: [{ slug: 'm1', title: 'One', lessons: [] }],
      projects: [],
      certificate: { minLessonCompletion: 1, requireFinalExam: true, requireProjects: true },
    }
    const first = cur.importCurriculum({ workspaceId: null }, doc as never, undefined, 'kim')
    expect(L.listAuthoringLog(first.courseId).map((r) => r.action)).toEqual(['created'])
    cur.importCurriculum({ workspaceId: null }, doc as never, undefined, 'kim')
    expect(L.listAuthoringLog(first.courseId).map((r) => r.action)).toEqual(['created', 'updated'])
  })

  it('names the items an import changed, one row each, next to the course row', () => {
    const lesson = { slug: 'l1', title: 'One', objective: 'Explain one' }
    const doc = (title: string) =>
      lhcfCourseSchema.parse({
        lhcf: 1 as const,
        slug: 'imported-items',
        title: 'Items',
        tags: [],
        outcomes: [],
        prerequisites: [],
        requiresCourses: [],
        skills: [],
        modules: [{ slug: 'm1', title: 'One', lessons: [{ ...lesson, title }] }],
        projects: [],
        certificate: { minLessonCompletion: 1, requireFinalExam: true, requireProjects: true },
      })
    const first = cur.importCurriculum({ workspaceId: null }, doc('One'), undefined, 'kim')
    // A brand-new course states its whole content: one row for the course, none per item.
    expect(L.listAuthoringLog(first.courseId).map((r) => r.action)).toEqual(['created'])

    cur.importCurriculum({ workspaceId: null }, doc('One, revised'), undefined, 'kim')
    const rows = L.listAuthoringLog(first.courseId)
    expect(rows.map((r) => r.action)).toEqual(['created', 'updated', 'updated'])
    const item = rows.find((r) => r.targetKind === 'lesson')
    expect(item).toMatchObject({ action: 'updated', targetKind: 'lesson', targetId: 'm1/l1' })
    // The unit holding the lesson did not change, so it gets no row of its own.
    expect(rows.filter((r) => r.targetKind === 'unit')).toEqual([])
  })

  it('names a lesson an import removed, and leaves an unchanged import with only the course row', () => {
    const doc = (lessons: { slug: string; title: string; objective: string }[]) =>
      lhcfCourseSchema.parse({
        lhcf: 1 as const,
        slug: 'imported-removals',
        title: 'Removals',
        tags: [],
        outcomes: [],
        prerequisites: [],
        requiresCourses: [],
        skills: [],
        modules: [{ slug: 'm1', title: 'One', lessons }],
        projects: [],
        certificate: { minLessonCompletion: 1, requireFinalExam: true, requireProjects: true },
      })
    const one = { slug: 'l1', title: 'One', objective: 'Explain one' }
    const two = { slug: 'l2', title: 'Two', objective: 'Explain two' }
    const first = cur.importCurriculum({ workspaceId: null }, doc([one, two]), undefined, 'kim')
    cur.importCurriculum({ workspaceId: null }, doc([one]), undefined, 'kim')
    const removed = L.listAuthoringLog(first.courseId).filter((r) => r.targetKind === 'lesson')
    expect(removed).toHaveLength(1)
    expect(removed[0]).toMatchObject({ action: 'deleted', targetId: 'm1/l2' })

    cur.importCurriculum({ workspaceId: null }, doc([one]), undefined, 'kim')
    const last = L.listAuthoringLog(first.courseId)
    expect(last.filter((r) => r.targetKind !== 'course')).toHaveLength(1)
  })

  it('names the items a publish put live, once each, and none when nothing changed', () => {
    const doc = (title: string) =>
      lhcfCourseSchema.parse({
        lhcf: 1,
        slug: 'published-items',
        title: 'Published',
        language: 'en',
        modules: [{ slug: 'm1', title: 'One', lessons: [{ slug: 'l1', title, objective: 'E' }] }],
      })
    const first = cur.importCurriculum({ workspaceId: null }, doc('One'), undefined, 'kim')
    cur.importCurriculum({ workspaceId: null }, doc('One'), undefined, 'kim')
    cur.importCurriculum({ workspaceId: null }, doc('One, revised'), undefined, 'kim')
    const day = Date.parse('2027-01-01T00:00:00.000Z')
    expect(R.publishCourse(first.courseId, day, undefined, 'ann').ok).toBe(true)

    const rows = L.listAuthoringLog(first.courseId)
    const publish = rows.findIndex((r) => r.action === 'published')
    expect(publish).toBeGreaterThan(-1)
    const named = rows.slice(publish + 1)
    expect(named).toHaveLength(1)
    expect(named[0]).toMatchObject({
      action: 'published_item',
      targetKind: 'lesson',
      targetId: 'm1/l1',
      actorId: 'ann',
    })

    // Nothing logged since that publish: the next one writes its own row and no item rows.
    R.publishCourse(first.courseId, day + 86_400_000, undefined, 'ann')
    const after = L.listAuthoringLog(first.courseId)
    expect(after.filter((r) => r.action === 'published_item')).toHaveLength(1)
    expect(after.filter((r) => r.action === 'published')).toHaveLength(2)
  })
})
