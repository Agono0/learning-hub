/** Exam attempts name no learner, so their two reads are for course staff only. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-staff-')), 's.db')

let role: 'publisher' | 'learner' = 'learner'
vi.mock('@/server/curriculum-identity', () => ({
  courseActor: async () => ({ principal: {}, actorId: 'someone', role }),
}))

let R: typeof import('../src/server/handlers/curriculum/exam-attempts/route')
beforeAll(async () => {
  R = await import('../src/server/handlers/curriculum/exam-attempts/route')
})

const get = (query: string) => R.GET(new Request(`http://x/api/curriculum/exam-attempts?${query}`))

describe('exam attempts reads', () => {
  it('refuse the attempt review to a caller who is not course staff', async () => {
    role = 'learner'
    const res = await get('courseId=1&attemptId=1')
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('staff_only')
  })

  it('refuse the course list to a caller who is not course staff', async () => {
    role = 'learner'
    const res = await get('courseId=1')
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('staff_only')
  })

  it('still answer course staff', async () => {
    role = 'publisher'
    expect((await get('courseId=999999')).status).toBe(404)
    expect((await get('courseId=999999&attemptId=1')).status).toBe(404)
  })
})
