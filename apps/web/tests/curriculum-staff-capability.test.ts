/**
 * The staff grading surfaces ask the principal for `courses.staff` (#2816).
 *
 * A key minted by the owner resolves to a principal that is the owner (`isOwner`) holding only the
 * capabilities its scopes translate to (`packages/core/src/auth/principal.ts:222`). `gradebook`,
 * `grading` and `marks` called `courseActor(req)` with no capability, so the gate settled who was
 * asking and the key's scopes decided nothing: a key holding only `page:read` read a course's
 * gradebook, read the unreleased feedback draft, released a mark, and exported the whole gradebook
 * CSV, all as its owner.
 *
 * Measured with a real key: `mintRestrictedKey` writes one through `createApiKey`, so the refusal
 * below is a real refusal of a real credential and not a stub answering.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-staff-')), 'test.db')

const ORIGIN = 'http://localhost'

let owner: TestOwner
let key: RestrictedKey
let gradebook: typeof import('@/server/handlers/curriculum/gradebook/route')
let grading: typeof import('@/server/handlers/curriculum/grading/route')
let marks: typeof import('@/server/handlers/curriculum/marks/route')

const asKey = (path: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function refusal(res: Response): Promise<void> {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  gradebook = await import('@/server/handlers/curriculum/gradebook/route')
  grading = await import('@/server/handlers/curriculum/grading/route')
  marks = await import('@/server/handlers/curriculum/marks/route')
})

describe('a key holding only page:read', () => {
  it('cannot read a course gradebook', async () => {
    await refusal(await gradebook.GET(asKey('/api/curriculum/gradebook?courseId=1')))
  })

  it('cannot set the gradebook categories', async () => {
    await refusal(
      await gradebook.POST(
        asKey('/api/curriculum/gradebook', {
          action: 'categories',
          courseId: 1,
          categories: [{ label: 'Quizzes', weight: 50 }],
        }),
      ),
    )
  })

  it('cannot read the unreleased feedback draft', async () => {
    await refusal(await grading.GET(asKey('/api/curriculum/grading?submissionId=1')))
  })

  it('cannot export the gradebook', async () => {
    await refusal(
      await grading.POST(asKey('/api/curriculum/grading', { action: 'export', courseId: 1 })),
    )
  })

  it('cannot read the marking scale', async () => {
    await refusal(await marks.GET(asKey('/api/curriculum/marks?courseId=1')))
  })

  it('cannot release a mark', async () => {
    await refusal(
      await marks.POST(asKey('/api/curriculum/marks', { action: 'release', submissionId: 1, raw: 10 })),
    )
  })
})

describe('the owner, whose session holds every capability', () => {
  it('still reads the gradebook', async () => {
    const res = await gradebook.GET(
      owner.request('/api/curriculum/gradebook?courseId=1', { method: 'GET' }),
    )
    expect(res.status).not.toBe(403)
  })

  it('still reads the marking scale', async () => {
    const res = await marks.GET(owner.request('/api/curriculum/marks?courseId=1', { method: 'GET' }))
    expect(res.status).not.toBe(403)
  })
})
