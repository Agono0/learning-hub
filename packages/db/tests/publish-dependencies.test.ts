/** Publishing a course that names a prerequisite the app does not have (LMS-213 rule 2). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pubdep-')), 'r.db')
let client: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')
let R: typeof import('../src/repos/enrollments')
let trackId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  client = core.getDb()
  schema = await import('../src/schema')
  R = await import('../src/repos/enrollments')
  trackId = client.insert(schema.tracks).values({ title: 'Deps', slug: 'deps' }).returning().get()!
    .id
})

const make = (slug: string, requiresCourses: string[] = []) =>
  client
    .insert(schema.courses)
    .values({
      trackId,
      title: slug,
      slug,
      order: 1,
      language: 'en',
      spec: { lhcf: 1, slug, title: slug, requiresCourses } as never,
    })
    .returning()
    .get()!.id

describe('publishing with an unresolved prerequisite', () => {
  it('refuses and names the missing prerequisite, then publishes once it exists', () => {
    const id = make('advanced-dep', ['basic-dep'])
    expect(R.publishCourse(id, 1000)).toEqual({
      ok: false,
      code: 'unresolved_prerequisite',
      missing: ['basic-dep'],
    })
    make('basic-dep')
    expect(R.publishCourse(id, 1000)).toMatchObject({ ok: true, publishedAt: 1000 })
  })

  it('publishes a course that names nothing, as before', () => {
    const id = make('plain-dep')
    expect(R.publishCourse(id, 2000)).toMatchObject({ ok: true, publishedAt: 2000 })
  })
})
