/** A learner (not course staff) cannot revoke or set a validity period (LMS-132, LMS-134). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cert-learner-')), 'r.db')

vi.mock('@/server/curriculum-identity', () => ({
  courseActor: async () => ({ principal: {}, actorId: 'learner-1', role: 'learner' }),
}))

// The lifecycle actions, replaced by spies. A refused request must not reach one of them at all, which
// is a different claim from "it answered 403": a handler that resolved the learner first and checked
// afterwards would still answer 403, and this is what catches that reordering.
const actions = vi.hoisted(() => ({
  reissue: vi.fn(() => ({ ok: false, error: { code: 'no_certificate' } })),
  recertify: vi.fn(() => ({ ok: false, error: { code: 'no_certificate' } })),
  revoke: vi.fn(() => ({ ok: false, error: { code: 'no_certificate' } })),
  setHolderName: vi.fn(() => ({ ok: false, error: { code: 'no_certificate' } })),
}))

// The route imports these from `@learning-hub/db/repos/certificate-lifecycle` (#4814), not from the
// package index, so an index mock intercepted none of them and every `not.toHaveBeenCalled()` below was
// true of a spy nothing could reach. The leaf is replaced with its real exports spread under the spies,
// so the refused paths still read through the real repository and the allowed path reaches a spy.
vi.mock('@learning-hub/db/repos/certificate-lifecycle', async (orig) => {
  const actual = await orig<typeof import('@learning-hub/db/repos/certificate-lifecycle')>()
  return { ...actual, ...actions }
})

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

  it('never reaches the certificate action when the POST names another learner', async () => {
    for (const key of Object.keys(actions) as (keyof typeof actions)[]) actions[key].mockClear()
    const act = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam', learnerId: 'x' }))
    expect(act.status).toBe(403)
    expect(actions.setHolderName).not.toHaveBeenCalled()
    expect(actions.reissue).not.toHaveBeenCalled()
    expect(actions.recertify).not.toHaveBeenCalled()
    expect(actions.revoke).not.toHaveBeenCalled()
  })

  it('reads the caller own certificate when the filter names them', async () => {
    const read = await L.GET(
      new Request('http://x/api/curriculum/certificate-lifecycle?courseId=1&learnerId=learner-1'),
    )
    expect(read.status).toBe(200)
    const body = (await read.json()) as { certificate: unknown; staff: boolean }
    expect(body.staff).toBe(false)
    expect(body.certificate).toBeNull()
  })

  it('lets a learner act on their own certificate, here reaching the not-found answer', async () => {
    actions.setHolderName.mockClear()
    const res = await L.POST(post({ action: 'holder', courseId: 1, name: 'Sam' }))
    // The positive half of the pair above. A refusal must skip the action, and an allowed request must
    // reach it; without this, the four `not.toHaveBeenCalled()` checks are satisfied by a spy that
    // nothing ever calls, which is exactly what the index mock made true here.
    expect(actions.setHolderName).toHaveBeenCalledTimes(1)
    expect(actions.setHolderName.mock.calls[0][0]).toBe(1)
    expect(actions.setHolderName.mock.calls[0][1]).toBe('Sam')
    expect(res.status).toBe(404)
  })
})
