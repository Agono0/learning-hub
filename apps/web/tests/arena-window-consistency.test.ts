/**
 * ARN-302: the nemesis ranking and the per-card timeline must read the same
 * settled grade-log window (ARENA_GRADE_LOG_WINDOW). Before the fix the card
 * route read 200 runs and the nemesis route 100, so a card whose arena
 * history sat between runs 101 and 200 showed a timeline but vanished from
 * the ranking. This test seeds 150 settled sessions with the target card in
 * the oldest 50 only: a 100-run window cannot see it, the shared window can.
 * Harness shape copied from apps/web/tests/arena-api.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-arena-window-test-')), 'arena.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  nemesis: typeof import('../src/server/handlers/arena/nemesis/route')
  cardRoute: typeof import('../src/server/handlers/arena/card/[id]/route')
  db: typeof import('@learning-hub/db')
  core: typeof import('@learning-hub/core')
}

let M: Modules
const TARGET = 4242
const SESSIONS = 150

beforeAll(async () => {
  M = {
    nemesis: await import('../src/server/handlers/arena/nemesis/route'),
    cardRoute: await import('../src/server/handlers/arena/card/[id]/route'),
    db: await import('@learning-hub/db'),
    core: await import('@learning-hub/core'),
  }
  const base = Date.parse('2026-08-01T12:00:00Z')
  for (let i = 0; i < SESSIONS; i++) {
    const gradeLog = [{ cardId: 7, grade: 3, confidence: 3, timeMs: 4000 }]
    if (i < 50) gradeLog.push({ cardId: TARGET, grade: 1, confidence: 4, timeMs: 9000 })
    M.db.db
      .insert(M.db.arenaSessions)
      .values({
        id: crypto.randomUUID(),
        deckIds: [1],
        cardIds: [7, TARGET],
        status: 'settled',
        gradeLog,
        settledAt: new Date(base + i * 60_000).toISOString(),
      })
      .run()
  }
})

describe('Arena insight routes share one grade-log window (ARN-302)', () => {
  it('the card route sees the target card in the oldest 50 of 150 settled runs', async () => {
    const res = await M.cardRoute.GET(Req(`http://localhost/api/arena/card/${TARGET}`))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.attempts).toHaveLength(50)
    expect(body.stats.cardId).toBe(TARGET)
  })

  it('the nemesis route reads the same window, not a shorter one', async () => {
    const res = await M.nemesis.GET(Req('http://localhost/api/arena/nemesis'))
    expect(res.status).toBe(200)
    const body = await res.json()
    // 150 sessions seeded; a legacy 100-run window would report 100.
    expect(body.sampledRuns).toBe(SESSIONS)
    // And the card from the oldest 50 sessions is part of the analysis.
    const text = JSON.stringify(body)
    expect(text).toContain(String(TARGET))
  })

  it('the shared window constant is the one both routes are built on', () => {
    expect(M.core.ARENA_GRADE_LOG_WINDOW).toBe(200)
    expect(SESSIONS).toBeLessThan(M.core.ARENA_GRADE_LOG_WINDOW)
    expect(SESSIONS).toBeGreaterThan(100)
  })
})
