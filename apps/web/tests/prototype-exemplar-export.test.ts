/**
 * POST /api/prototype-exemplar {action:'exportSessions'} handler integration
 * test (CAT-909): the full session ledger exports oldest first with trials
 * and metrics intact, independent of the 100-row listSessions cap.
 * Harness shape copied from apps/web/tests/insights-handler.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-pe-export-test-')), 'sessions.db')
process.env.LEARNING_HUB_DB = tempDbFile

// The domain's own subpaths, not the `@learning-hub/core` root barrel: #4476 moved
// prototype-exemplar off the barrel, and the barrel no longer re-exports it. A `typeof
// import('@learning-hub/core')` here compiles and then reads `undefined` at run time.
type Modules = {
  route: typeof import('../src/server/handlers/prototype-exemplar/route')
  db: typeof import('@learning-hub/db')
  content: typeof import('@learning-hub/core/prototype-exemplar/content')
  engine: typeof import('@learning-hub/core/prototype-exemplar/prototype-exemplar-engine')
}
let M: Modules

type Exported = {
  id: number
  setId: string
  trials: unknown
  metrics: { cri: number }
  accuracy: number
  createdAt: string
}

async function post(action: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await M.route.POST(
    new Request('http://localhost/api/prototype-exemplar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action }),
    }),
  )
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

beforeAll(async () => {
  M = {
    route: await import('../src/server/handlers/prototype-exemplar/route'),
    db: await import('@learning-hub/db'),
    content: await import('@learning-hub/core/prototype-exemplar/content'),
    engine: await import('@learning-hub/core/prototype-exemplar/prototype-exemplar-engine'),
  }
  const set = M.content.BIRD_TYPICALITY_SET
  const classifications: Record<string, 'A' | 'B'> = {
    'bird-robin-old': 'A',
    'bird-eagle': 'A',
    'bird-penguin-old': 'B',
  }
  const submission = {
    setId: set.id,
    typicalityRatings: { 'bird-robin-old': 1, 'bird-eagle': 2, 'bird-penguin-old': 5 },
    classifications,
  }
  const evaluation = M.engine.evaluateCategorizationSession(set, submission)
  const days = ['2026-11-26T09:00:00.000Z', '2026-11-27T09:00:00.000Z', '2026-11-28T09:00:00.000Z']
  for (const createdAt of days) {
    M.db.saveSession({ setId: set.id, submission, evaluation, createdAt })
  }
})

describe('POST /api/prototype-exemplar exportSessions (CAT-909)', () => {
  it('exports every session oldest first with trials and metrics', async () => {
    const { status, body } = await post('exportSessions')
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.count).toBe(3)

    const sessions = body.sessions as Exported[]
    expect(sessions).toHaveLength(3)
    const ids = sessions.map((s) => s.id)
    expect([...ids]).toEqual([...ids].sort((a, b) => a - b))
    expect(sessions.map((s) => s.createdAt)).toEqual([
      '2026-11-26T09:00:00.000Z',
      '2026-11-27T09:00:00.000Z',
      '2026-11-28T09:00:00.000Z',
    ])
    for (const s of sessions) {
      expect(s.trials).toMatchObject({ setId: M.content.BIRD_TYPICALITY_SET.id })
      expect(typeof s.metrics.cri).toBe('number')
      expect(typeof s.accuracy).toBe('number')
    }
  })

  it('is the reverse order of the newest-first listSessions read', async () => {
    const { body } = await post('listSessions')
    const listed = body.sessions as Exported[]
    const { body: exportedBody } = await post('exportSessions')
    const exported = exportedBody.sessions as Exported[]
    expect(exported.map((s) => s.id)).toEqual(listed.map((s) => s.id).reverse())
  })
})
