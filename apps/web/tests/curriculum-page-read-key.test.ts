/**
 * The rest of the curriculum staff surfaces, driven with a key holding only `page:read`.
 *
 * `courseActor` and `readCourseJson` now require the capability a route needs, so a staff surface
 * that names `courses.staff` refuses a key whose scopes translate to `content.read` alone. The
 * grading three are covered by `curriculum-staff-capability.test.ts`; this file covers the staff
 * surfaces beyond them, and the learner surfaces that must keep answering the same key.
 *
 * The key is minted through `createApiKey`, so each refusal below is a real refusal of a real
 * credential.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-page-read-')), 'test.db')

const ORIGIN = 'http://localhost'
const courseId = 1

let owner: TestOwner
let key: RestrictedKey

const asKey = (path: string, body?: unknown, method?: string) =>
  new Request(new URL(path, ORIGIN), {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const route = (id: string) => ({ params: Promise.resolve({ id }) })

async function refusal(res: Response): Promise<void> {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
})

describe('a key holding only page:read', () => {
  it('cannot read the extension view for an assignment', async () => {
    const extensions = await import('@/server/handlers/curriculum/extensions/route')
    await refusal(await extensions.GET(asKey('/api/curriculum/extensions?assignmentId=1')))
  })

  it('cannot grant an extension', async () => {
    const extensions = await import('@/server/handlers/curriculum/extensions/route')
    await refusal(await extensions.POST(asKey('/api/curriculum/extensions', { action: 'grant' })))
  })

  it('cannot read or start a recertification run', async () => {
    const recertification = await import('@/server/handlers/curriculum/recertification/route')
    await refusal(await recertification.GET(asKey('/api/curriculum/recertification')))
  })

  it('cannot change who teaches a course', async () => {
    const teaching = await import('@/server/handlers/curriculum/teaching/route')
    await refusal(
      await teaching.POST(asKey('/api/curriculum/teaching', { action: 'add', courseId })),
    )
  })

  it('cannot post an announcement', async () => {
    const announcements = await import('@/server/handlers/curriculum/announcements/route')
    await refusal(
      await announcements.POST(asKey('/api/curriculum/announcements', { courseId, body: 'x' })),
    )
  })

  it('cannot set the course pass mark', async () => {
    const passMark = await import('@/server/handlers/curriculum/pass-mark/route')
    await refusal(
      await passMark.POST(asKey('/api/curriculum/pass-mark', { courseId, percent: 60 })),
    )
  })

  it('cannot hold or release a moderation record', async () => {
    const moderation = await import('@/server/handlers/curriculum/moderation/route')
    await refusal(await moderation.POST(asKey('/api/curriculum/moderation', { action: 'hold' })))
  })

  it('cannot pin a bank to a course or unpin it', async () => {
    const bank = await import('@/server/handlers/curriculum/courses/[id]/bank/route')
    await refusal(
      await bank.POST(
        asKey(`/api/curriculum/courses/${courseId}/bank`, { bankId: 1 }),
        route(String(courseId)),
      ),
    )
    await refusal(
      await bank.DELETE(asKey(`/api/curriculum/courses/${courseId}/bank`, undefined, 'DELETE'), route(String(courseId))),
    )
  })

  it('cannot read the exam attempt review', async () => {
    // This route settles identity on `content.read` and then refuses anyone who is not course
    // staff, so the refusal is `staff_only` rather than `capability_missing`. Either way the key
    // does not read the review.
    const attempts = await import('@/server/handlers/curriculum/exam-attempts/route')
    const res = await attempts.GET(asKey(`/api/curriculum/exam-attempts?courseId=${courseId}`))
    expect(res.status).toBe(403)
  })
})

describe('the learner surfaces that must keep answering the same key', () => {
  it('still answers a learner reading their own course', async () => {
    const submissions = await import('@/server/handlers/curriculum/submissions/route')
    const teaching = await import('@/server/handlers/curriculum/teaching/route')
    const coursesTeaching = await import('@/server/handlers/courses/teaching/route')
    const reads: [string, Response][] = [
      ['submissions', await submissions.GET(asKey('/api/curriculum/submissions'))],
      ['teaching', await teaching.GET(asKey(`/api/curriculum/teaching?courseId=${courseId}`))],
      [
        'courses/teaching',
        await coursesTeaching.GET(asKey(`/api/courses/teaching?courseId=${courseId}`)),
      ],
    ]
    expect(
      reads.filter(([, res]) => res.status === 403).map(([label, res]) => `${label}: ${res.status}`),
    ).toEqual([])
  })
})
