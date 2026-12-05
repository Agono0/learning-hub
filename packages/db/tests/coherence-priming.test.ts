import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { calculateHrvMetrics } from '@learning-hub/core/coherence'
import { initDb } from '../src/client'
import {
  listPrimingSessions,
  primingSummary,
  savePrimingSession,
} from '../src/repos/coherence-priming'

const metrics = calculateHrvMetrics([810, 840, 800, 850, 810, 860, 820])

// Hermetic: an in-memory database built from the real schema, never the dev db.
type TestDb = Awaited<ReturnType<typeof initDb>>
/**
 * A fresh database file per test: `initDb` hands back the process-wide connection for a path it
 * has already opened, so two tests sharing ':memory:' would share their rows.
 */
let fileCounter = 0
const makeTestDb = (): Promise<TestDb> =>
  initDb({ path: path.join(os.tmpdir(), `lh-priming-${process.pid}-${fileCounter++}.db`) })

const session = (overrides: Partial<Parameters<typeof savePrimingSession>[0]> = {}) => ({
  protocol: 'resonance_0_1hz',
  startedAt: '2026-12-05T03:00:00.000Z',
  completedAt: '2026-12-05T03:02:00.000Z',
  durationSeconds: 120,
  source: 'review' as const,
  metrics,
  ...overrides,
})

describe('coherence priming sessions', () => {
  it('stores a completed session and reads it back as the newest one', async () => {
    const db = await makeTestDb()
    const row = savePrimingSession(session(), db)
    expect(row.id).toBeGreaterThan(0)
    expect(row.protocol).toBe('resonance_0_1hz')
    expect(row.coherenceRatio).toBe(metrics.coherenceRatio)
    expect(row.cognitiveReadinessScore).toBe(metrics.cognitiveReadinessScore)

    const summary = primingSummary(db)
    expect(summary.total).toBe(1)
    expect(summary.last?.id).toBe(row.id)
  })

  it('is append-only: two sessions both stay, newest first', async () => {
    const db = await makeTestDb()
    savePrimingSession(session(), db)
    const second = savePrimingSession(
      session({
        protocol: 'box_focus',
        startedAt: '2026-12-05T04:00:00.000Z',
        completedAt: '2026-12-05T04:02:00.000Z',
        source: 'physiology',
      }),
      db,
    )
    const rows = listPrimingSessions(10, db)
    expect(rows).toHaveLength(2)
    expect(rows[0].id).toBe(second.id)
    expect(rows[1].source).toBe('review')
  })

  it('reports nothing before the first session instead of inventing one', async () => {
    const db = await makeTestDb()
    expect(primingSummary(db)).toEqual({ total: 0, last: null })
    expect(listPrimingSessions(10, db)).toEqual([])
  })
})
