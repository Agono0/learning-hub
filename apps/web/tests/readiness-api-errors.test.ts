/**
 * Exam readiness API, the paths the report suite does not reach: every schema
 * bound one step past its edge, the runner-failure mapping, the gain-row cap
 * the handler pins, and the anchor branch that must not call the runner at all.
 *
 * The runner is stubbed here so a domain failure can be aimed at a status of its
 * own; `apps/web/tests/readiness-api.test.ts` drives the same route against a
 * real database for the report shape, the anchors and the read-only promise.
 * Both suites go through the shim at `apps/web/app/api/readiness/route.ts`,
 * which is the module the browser calls.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listReadinessExams, runReadiness } from '@learning-hub/db/repos/readiness'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-readiness-bounds-')), 'r.db')

// The principal is not what this suite is about: the real one, with a real
// session, is exercised in readiness-api.test.ts.
vi.mock('@/lib/auth', () => ({
  requirePrincipal: () => ({ isOwner: true, actorId: 'owner-test', workspaceId: null }),
}))

// No database is opened here. The handler only passes this handle through to the
// runner, which is stubbed.
vi.mock('@/lib/db', () => ({ db: { stub: 'readiness bounds' } }))

// The handler imports both of these from `@learning-hub/db/repos/readiness` (#4814), not from the
// package index, so the mock names that module and the import above reads the spies from it too. The
// leaf keeps its real exports; only the two the handler takes are replaced.
vi.mock('@learning-hub/db/repos/readiness', async () => {
  const actual =
    await vi.importActual<typeof import('@learning-hub/db/repos/readiness')>(
      '@learning-hub/db/repos/readiness',
    )
  return { ...actual, listReadinessExams: vi.fn(() => []), runReadiness: vi.fn() }
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any

let route: typeof import('../app/api/readiness/route')

const PATH = 'http://localhost/api/readiness'
const DAY = '2026-12-01'

async function get(qs = ''): Promise<{ status: number; body: Json }> {
  const res = await route.GET(new Request(`${PATH}${qs}`))
  return { status: res.status, body: await res.json() }
}

/** The shape `runReadiness` answers on success: the report fields spread into the body. */
function reportOk() {
  return {
    ok: true as const,
    value: {
      report: { title: 'Anatomy final', assumptions: ['model estimates'] },
      review: { top: [], assumptions: ['model estimates'] },
    },
  }
}

beforeAll(async () => {
  route = await import('../app/api/readiness/route')
})

beforeEach(() => {
  vi.mocked(runReadiness).mockReset()
  vi.mocked(runReadiness).mockResolvedValue(reportOk() as never)
  vi.mocked(listReadinessExams).mockReset()
  vi.mocked(listReadinessExams).mockReturnValue([] as never)
})

describe('GET /api/readiness query bounds', () => {
  it('accepts target at both ends of 0.5 to 0.99 and rejects one step outside', async () => {
    expect((await get(`?date=${DAY}&target=0.5`)).status).toBe(200)
    expect((await get(`?date=${DAY}&target=0.99`)).status).toBe(200)
    expect((await get(`?date=${DAY}&target=0.49`)).status).toBe(400)
    expect((await get(`?date=${DAY}&target=1`)).status).toBe(400)
  })

  it('accepts perDay 0 to 1000 and budget 0 to 5000, and rejects one step past each', async () => {
    expect((await get(`?date=${DAY}&perDay=0`)).status).toBe(200)
    expect((await get(`?date=${DAY}&perDay=1000`)).status).toBe(200)
    expect((await get(`?date=${DAY}&perDay=1001`)).status).toBe(400)
    expect((await get(`?date=${DAY}&perDay=-1`)).status).toBe(400)
    expect((await get(`?date=${DAY}&budget=5000`)).status).toBe(200)
    expect((await get(`?date=${DAY}&budget=5001`)).status).toBe(400)
  })

  it('caps deckIds at 200 positive integers', async () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join(',')
    expect((await get(`?date=${DAY}&deckIds=${ids(200)}`)).status).toBe(200)
    expect((await get(`?date=${DAY}&deckIds=${ids(201)}`)).status).toBe(400)
    expect((await get(`?date=${DAY}&deckIds=1,x`)).status).toBe(400)
    expect((await get(`?date=${DAY}&deckIds=0`)).status).toBe(400)
  })

  it('holds the title to 1 to 120 characters after trimming', async () => {
    expect((await get(`?date=${DAY}&title=${'a'.repeat(120)}`)).status).toBe(200)
    expect((await get(`?date=${DAY}&title=${'a'.repeat(121)}`)).status).toBe(400)
    expect((await get(`?date=${DAY}&title=%20%20`)).status).toBe(400)
  })

  it('answers a schema failure as one bare 400 with no field detail', async () => {
    const { status, body } = await get(`?date=${DAY}&plan=sometimes`)
    expect(status).toBe(400)
    expect(body).toEqual({ ok: false, error: 'invalid query' })
  })
})

describe('GET /api/readiness runner mapping', () => {
  it('keeps the runner status and its error text verbatim', async () => {
    vi.mocked(runReadiness).mockResolvedValue({
      ok: false,
      status: 409,
      error: 'no cards are due for this exam',
    } as never)
    const { status, body } = await get(`?examId=3`)
    expect(status).toBe(409)
    expect(body).toEqual({ ok: false, error: 'no cards are due for this exam' })
  })

  it('spreads a successful report into the top level, not under value', async () => {
    const { status, body } = await get(`?examId=3`)
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.report.title).toBe('Anatomy final')
    expect(body.review.top).toEqual([])
    expect(body.value).toBeUndefined()
  })

  it('pins maxGainRows to 50 and passes the parsed query through', async () => {
    await get(`?examId=3&plan=capacity&perDay=7&target=0.9&budget=11`)
    expect(runReadiness).toHaveBeenCalledTimes(1)
    const [query, options] = vi.mocked(runReadiness).mock.calls[0]!
    expect(query).toEqual({
      examId: 3,
      plan: 'capacity',
      perDay: 7,
      target: 0.9,
      budget: 11,
    })
    expect(options).toMatchObject({ maxGainRows: 50 })
  })

  it('leaves the date shape to the runner and maps its 400 back', async () => {
    // The handler checks the length, not the shape: a malformed date reaches the
    // runner, and the 400 the other suite sees comes from there, not from zod.
    vi.mocked(runReadiness).mockResolvedValue({
      ok: false,
      status: 400,
      error: 'date must be YYYY-MM-DD or an ISO timestamp',
    } as never)
    const { status, body } = await get(`?date=not-a-date`)
    expect(status).toBe(400)
    expect(body.error).toBe('date must be YYYY-MM-DD or an ISO timestamp')
    expect(vi.mocked(runReadiness).mock.calls[0]![0]).toMatchObject({ date: 'not-a-date' })
  })
})

describe('GET /api/readiness anchors', () => {
  it('lists the anchors and never touches the runner, whatever else the query says', async () => {
    const { status, body } = await get(`?plan=capacity&budget=999&perDay=5`)
    expect(status).toBe(200)
    expect(body).toEqual({ ok: true, exams: [] })
    expect(listReadinessExams).toHaveBeenCalledTimes(1)
    expect(runReadiness).not.toHaveBeenCalled()
  })

  it('runs the report as soon as an exam is named', async () => {
    await get(`?examId=3`)
    expect(runReadiness).toHaveBeenCalledTimes(1)
    expect(listReadinessExams).not.toHaveBeenCalled()
  })
})

describe('the shim', () => {
  it('pins the Node runtime, because the report reads the database', () => {
    expect(route.runtime).toBe('nodejs')
  })
})
