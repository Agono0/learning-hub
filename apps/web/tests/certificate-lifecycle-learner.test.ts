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

  // The refusal this route has always given for another id, byte for byte: status 403, error text and
  // code unchanged. A learner aiming the filter at someone else gets exactly this, nothing new.
  const OLD_REFUSAL = '{"error":"The certificate is always read as you","code":"actor_mismatch"}'

  it('answers another learner id with the refusal this route always gave', async () => {
    const read = await L.GET(
      new Request(
        'http://x/api/curriculum/certificate-lifecycle?courseId=1&learnerId=someone-else',
      ),
    )
    expect(read.status).toBe(403)
    expect(await read.text()).toBe(OLD_REFUSAL)
  })

  it('refuses a POST that names another learner, with the same refusal', async () => {
    const act = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam', learnerId: 'x' }))
    expect(act.status).toBe(403)
    expect(await act.text()).toBe(OLD_REFUSAL)
  })

  it('reads the caller own certificate when the filter names them', async () => {
    const read = await L.GET(
      new Request(
        'http://x/api/curriculum/certificate-lifecycle?courseId=1&learnerId=learner-1',
      ),
    )
    expect(read.status).toBe(200)
    const body = (await read.json()) as { certificate: unknown; staff: boolean }
    expect(body.staff).toBe(false)
    expect(body.certificate).toBeNull()
  })

  it('lets a learner act on their own certificate, here reaching the not-found answer', async () => {
    const res = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam' }))
    expect(res.status).toBe(404)
  })
})
