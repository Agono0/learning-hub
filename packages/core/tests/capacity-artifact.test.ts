/**
 * The capacity panel reads a written measurement, so this check writes it when asked
 * (UPDATE_CAPACITY=1) and otherwise asserts the artifact is present and consistent.
 *
 * The source is recorded honestly: `fixture` until the measurement job exists, because no job
 * measures the real database yet (REL-1101 baseline is still empty). A panel that showed fixture
 * numbers without saying so would be the exact thing this spec is about.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  buildCapacityArtifact,
  measurementRun,
  type CapacityArtifact,
  type TableMeasurement,
} from '../src/capacity/table-sizes'

/** `packages/core`, resolved from this file's own path, so the suite runs from the repo root or the package. */
const CORE = join(dirname(fileURLToPath(import.meta.url)), '..')
const ARTIFACT = join(CORE, 'src/capacity/capacity.artifact.json')

const previous: readonly TableMeasurement[] = [
  { table: 'cards', rowEstimate: 1200, sizeBytes: 900_000, measuredAt: '2026-11-25T00:00:00.000Z' },
  {
    table: 'revlog',
    rowEstimate: 400_000,
    sizeBytes: 12_000_000,
    measuredAt: '2026-11-25T00:00:00.000Z',
  },
  { table: 'deck', rowEstimate: 40, sizeBytes: 20_000, measuredAt: '2026-11-25T00:00:00.000Z' },
]

const statistics: readonly TableMeasurement[] = [
  { table: 'cards', rowEstimate: 1400, sizeBytes: 980_000, measuredAt: '2026-12-02T00:00:00.000Z' },
  {
    table: 'revlog',
    rowEstimate: 520_000,
    sizeBytes: 15_500_000,
    measuredAt: '2026-12-02T00:00:00.000Z',
  },
  { table: 'deck', rowEstimate: 41, sizeBytes: 20_500, measuredAt: '2026-12-02T00:00:00.000Z' },
]

describe('the capacity artifact', () => {
  it('writes the artifact the panel reads when asked, and only when asked', () => {
    if (process.env.UPDATE_CAPACITY === '1') {
      const artifact = buildCapacityArtifact({
        measuredAt: new Date().toISOString(),
        commit: process.env.GIT_COMMIT ?? 'unknown',
        source: 'fixture',
        run: measurementRun({
          tables: ['cards', 'revlog', 'deck', 'notification_log'],
          statistics,
          measuredAt: '2026-12-02T00:00:00.000Z',
        }),
        previous,
      })
      writeFileSync(ARTIFACT, `${JSON.stringify(artifact, null, 2)}\n`)
    }
    const artifact = JSON.parse(readFileSync(ARTIFACT, 'utf8')) as CapacityArtifact
    expect(artifact.source).toBe('fixture')
    expect(artifact.measurements.length).toBeGreaterThan(0)
    expect(artifact.jobLimits.length).toBeGreaterThan(0)
  })

  it('carries the flags, the missing tables and the budgets the panel shows', () => {
    const artifact = JSON.parse(readFileSync(ARTIFACT, 'utf8')) as CapacityArtifact
    expect(artifact.flags.map((flag) => flag.table)).toContain('revlog')
    expect(artifact.missing).toContain('notification_log')
    expect(artifact.budgets.courseBytes).toBe(500 * 1024 * 1024)
    expect(artifact.retentionDays).toBe(90)
    expect(artifact.backlogAlertDepth).toBe(500)
  })
})
