/** The change log's write paths (LMS-167 rule 8): a publish writes one row, a refusal none. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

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
    const first = cur.importCurriculum(doc as never, undefined, 'kim')
    expect(L.listAuthoringLog(first.courseId).map((r) => r.action)).toEqual(['created'])
    cur.importCurriculum(doc as never, undefined, 'kim')
    expect(L.listAuthoringLog(first.courseId).map((r) => r.action)).toEqual(['created', 'updated'])
  })
})
