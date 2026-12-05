/** The catalogue handler: stored-field filters, course order, and an empty result that names the filter. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-catapi-')), 'c.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/courses/catalogue/route')

type Body = {
  rows: { id: number; title: string; noEstimate: boolean; languageNotStated: boolean }[]
  count: number
  order: string
  emptyReason: { kind: string; level?: string; language?: string; hours?: string } | null
  levels: string[]
  bands: { id: string }[]
  languages: string[]
}

const get = async (query = '') =>
  (await (
    await R.GET(new Request(`http://x/api/curriculum/courses/catalogue${query}`))
  ).json()) as Body

beforeAll(async () => {
  const { getDb, courses, tracks } = await import('@learning-hub/db')
  const db = getDb()
  db.delete(courses).run()
  db.delete(tracks).run()
  const first = db
    .insert(tracks)
    .values({ title: 'Foundations' })
    .returning({ id: tracks.id })
    .all()[0]!
  const second = db
    .insert(tracks)
    .values({ title: 'Practice' })
    .returning({ id: tracks.id })
    .all()[0]!
  const insert = (values: Record<string, unknown>) =>
    db
      .insert(courses)
      .values(values as never)
      .returning({ id: courses.id })
      .all()[0]!.id
  insert({
    trackId: first.id,
    title: 'Bridge basics',
    order: 1,
    level: 'beginner',
    language: 'en',
    estHours: 3,
  })
  insert({
    trackId: first.id,
    title: 'Defence',
    order: 2,
    level: 'intermediate',
    language: 'ar',
    estHours: 12,
  })
  insert({
    trackId: second.id,
    title: 'Squeezes',
    order: 1,
    level: 'advanced',
    language: null,
    estHours: null,
  })
  R = await import('../src/server/handlers/curriculum/courses/catalogue/route')
})

describe('the catalogue', () => {
  it('lists every course in course order and says so', async () => {
    const body = await get()
    expect(body.count).toBe(3)
    expect(body.order).toBe('course_order')
    expect(body.rows.map((row) => row.title)).toEqual(['Bridge basics', 'Defence', 'Squeezes'])
  })

  it('filters by level', async () => {
    const body = await get('?level=beginner')
    expect(body.rows.map((row) => row.title)).toEqual(['Bridge basics'])
  })

  it('filters by language, and a course with no language only appears without a language filter', async () => {
    expect((await get('?language=ar')).rows.map((row) => row.title)).toEqual(['Defence'])
    const all = await get()
    expect(all.rows.find((row) => row.title === 'Squeezes')?.languageNotStated).toBe(true)
  })

  it('filters by the hours band and keeps a course with no estimate, labelled', async () => {
    const body = await get('?hours=under5')
    expect(body.rows.map((row) => row.title)).toEqual(['Bridge basics', 'Squeezes'])
    expect(body.rows.find((row) => row.title === 'Squeezes')?.noEstimate).toBe(true)
  })

  it('names the filter that emptied the result', async () => {
    const body = await get('?language=fr')
    expect(body.count).toBe(0)
    expect(body.emptyReason).toEqual({ kind: 'language', language: 'fr' })
  })

  it('says a combination emptied it when more than one filter would bring rows back', async () => {
    // Either filter removed brings rows back, so neither one alone emptied the grid.
    const body = await get('?level=beginner&language=ar')
    expect(body.count).toBe(0)
    expect(body.emptyReason).toEqual({ kind: 'combination' })
  })

  it('offers only the levels and languages it actually has', async () => {
    const body = await get()
    expect(body.levels).toEqual(['beginner', 'intermediate', 'advanced'])
    expect(body.languages).toEqual(['ar', 'en'])
    expect(body.bands.map((band) => band.id)).toEqual(['under5', 'under20', 'over20'])
  })

  it('carries no learner identifier and no popularity or rating anywhere', async () => {
    const body = await get()
    const json = JSON.stringify(body)
    expect(json).not.toMatch(/learner|popularity|rating|enrolments/i)
  })

  it('ignores a level or band that is not a stored value', async () => {
    const body = await get('?level=expert&hours=forever')
    expect(body.count).toBe(3)
  })
})
