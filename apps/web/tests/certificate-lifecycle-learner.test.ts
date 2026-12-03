/** A learner (not course staff) cannot revoke or set a validity period (LMS-132, LMS-134). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cert-learner-')), 'r.db')

vi.mock('@/server/curriculum-identity', () => ({
  courseActor: async () => ({ principal: {}, actorId: 'learner-1', role: 'learner' }),
}))

let L: typeof import('../src/server/handlers/curriculum/certificate-lifecycle/route')
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/certificate-lifecycle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  L = await import('../src/server/handlers/curriculum/certificate-lifecycle/route')
})

describe('learner permissions', () => {
  it('refuses revoke and validity with 403', async () => {
    const revoke = await L.POST(post({ action: 'revoke', courseId: 1, reason: 'issued_in_error' }))
    expect(revoke.status).toBe(403)
    const validity = await L.POST(post({ action: 'validity', courseId: 1, months: 12 }))
    expect(validity.status).toBe(403)
  })

  it('refuses to read or act on another learner certificate', async () => {
    const read = await L.GET(
      new Request(
        'http://x/api/curriculum/certificate-lifecycle?courseId=1&learnerId=someone-else',
      ),
    )
    expect(read.status).toBe(403)
    const act = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam', learnerId: 'x' }))
    expect(act.status).toBe(403)
  })

  it('lets a learner act on their own certificate, here reaching the not-found answer', async () => {
    const res = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam' }))
    expect(res.status).toBe(404)
  })
})
