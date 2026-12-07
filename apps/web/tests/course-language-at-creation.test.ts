/**
 * A course carries the language its author stated, and none when they stated none (#3306).
 *
 * The column is read back by `contentDirection`, which falls back to it only for text with no
 * letters of its own - so a wrong value misdirects exactly the content that cannot correct itself,
 * while a missing value reads as "not stated" and the `language` action corrects it later. That is
 * why the request field is optional and why a malformed tag is refused rather than stored.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-language-')), 'lang.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let route: typeof import('@/server/handlers/curriculum/route')
let store: typeof import('@learning-hub/db')

beforeAll(async () => {
  route = await import('@/server/handlers/curriculum/route')
  store = await import('@learning-hub/db')
})

/** The smallest manual course the route accepts: one unit, one lesson with a Bloom verb. */
const course = (extra: Record<string, unknown> = {}) => ({
  manual: {
    title: 'Course with a language',
    units: [
      {
        title: 'Unit',
        lessons: [{ title: 'Lesson', objective: 'Define the term', bloomVerb: 'define' }],
      },
    ],
  },
  ...extra,
})

const post = (body: unknown) =>
  route.POST(
    new Request('http://localhost/api/curriculum', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const languageOf = (id: number) =>
  store
    .getDb()
    .select()
    .from(store.courses)
    .all()
    .find((c) => c.id === id)?.language ?? null

describe('the language a course is created with', () => {
  it('stores the tag the author stated', async () => {
    const res = await post(course({ language: 'ar' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { courseId: number }
    expect(languageOf(body.courseId)).toBe('ar')
  })

  it('stores nothing when the author stated nothing, rather than guessing', async () => {
    const res = await post(course())
    expect(res.status).toBe(200)
    const body = (await res.json()) as { courseId: number }
    expect(languageOf(body.courseId)).toBeNull()
  })

  it('refuses a tag that is not a language tag', async () => {
    const res = await post(course({ language: 'not a tag' }))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code?: string }).code).toBe('invalid_language')
  })
})
