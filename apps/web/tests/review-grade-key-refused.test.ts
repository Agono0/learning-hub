/**
 * The grade write refuses a key that holds no `study.state` (#3901).
 *
 * `POST /api/review` grades a card, which writes the review log and moves the schedule. It asks for
 * `study.state`; `SCOPE_CAPABILITIES` maps no scope to that capability, so every key is refused and
 * only an owner session (or an in-process caller, both `*`) gets through.
 *
 * This is the behavioural half of `tests/review-grade-capability.test.ts`, which is a source check.
 * The principal here is a real key with `page:write`: it carries `content.read`, `content.create`
 * and `content.edit`, and no `study.state`, so the route must answer 403 `capability_missing`.
 * Remove the capability from the handler and this test stops seeing 403, which is the point.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-gate-')), 'api.db')

// Mocked where `apps/web/src/lib/auth.ts` reads the lookup from. #4814 (5e81df2a2) moved that
// import off the `@learning-hub/db` index and onto this deep module, so a mock on the index
// intercepted nothing: the real `authenticateKey` ran, refused the test bearer as `key_refused`,
// and every keyed request answered 401 before any route code ran.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () => restrictedPrincipalLookup(real.principalLookup()),
  }
})

const ORIGIN = 'http://localhost:3000'
const headers = restrictedBearerHeaders(ORIGIN)

let review: typeof import('@/server/handlers/review/route')

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB }))
  await makeTestOwner({ origin: ORIGIN })
  review = await import('@/server/handlers/review/route')
})

describe('a key with no study.state', () => {
  it('cannot grade a card', async () => {
    const res = await review.POST(
      new Request(new URL('/api/review', ORIGIN), {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ cardId: 1, grade: 3, confidence: 1, timeMs: 900 }),
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})
