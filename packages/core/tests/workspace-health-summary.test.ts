import { describe, expect, it } from 'vitest'
import {
  BACKUP_STALE_DAYS,
  HEALTH_ROWS,
  METER_NEAR_LIMIT_SHARE,
  ageInDays,
  backupAgeRow,
  healthSummary,
  metersRow,
} from '../src/reporting/health'

const NOW = '2026-12-03T12:00:00.000Z'

describe('the workspace health summary (RPT-001)', () => {
  it('keeps main\'s row set and order, and states when it was computed', () => {
    const summary = healthSummary({
      computedAt: NOW,
      viewerIsAdmin: true,
      readings: HEALTH_ROWS.map((key) => ({ key, ok: true, healthy: true, line: 'fine' })),
    })
    expect(summary.rows.map((r) => r.key)).toEqual([...HEALTH_ROWS])
    expect(summary.rows.every((r) => r.state === 'healthy')).toBe(true)
    expect(summary.computedAt).toBe(NOW)
    expect(summary.emptyState).toBe('Nothing needs attention.')
  })

  it('says unavailable for a source that could not be read, without failing the page', () => {
    const summary = healthSummary({
      computedAt: NOW,
      viewerIsAdmin: true,
      readings: HEALTH_ROWS.filter((key) => key !== 'backup').map((key) => ({
        key,
        ok: true,
        healthy: true,
        line: 'fine',
      })),
    })
    const backup = summary.rows.find((r) => r.key === 'backup')
    expect(backup?.state).toBe('unavailable')
    expect(backup?.line).toContain('could not be read')
  })

  it('shows a member no workspace rows', () => {
    const summary = healthSummary({ computedAt: NOW, viewerIsAdmin: false, readings: [] })
    expect(summary.rows).toEqual([])
  })
})

describe('the meter row', () => {
  it('states the near-limit share rather than leaving the reader to guess', () => {
    expect(METER_NEAR_LIMIT_SHARE).toBe(0.9)
    const row = metersRow([{ name: 'notes', used: 90, limit: 100 }])
    expect(row.healthy).toBe(false)
    expect(row.line).toContain('notes')
    expect(row.line).toContain('90 of 100')
    expect(row.line).toContain('90%')
  })

  it('treats a meter below the share as inside its limit', () => {
    expect(metersRow([{ name: 'notes', used: 89, limit: 100 }]).healthy).toBe(true)
  })

  it('names the meter at or over the limit before one that is only close', () => {
    const row = metersRow([
      { name: 'notes', used: 95, limit: 100 },
      { name: 'cards', used: 100, limit: 100 },
    ])
    expect(row.healthy).toBe(false)
    expect(row.line).toContain('cards')
    expect(row.line).toContain('at or over the limit')
  })

  it('never reads an unreadable source as a healthy zero', () => {
    const row = metersRow(null)
    expect(row.healthy).toBe(false)
    expect(row.line).toContain('could not be read')
  })
})

describe('the backup row', () => {
  it('counts the age in whole days', () => {
    expect(ageInDays('2026-12-01T12:00:00.000Z', NOW)).toBe(2)
    expect(ageInDays('2026-12-03T11:00:00.000Z', NOW)).toBe(0)
    expect(ageInDays(NOW, NOW)).toBe(0)
  })

  it('calls a backup inside the stale window healthy and names the days', () => {
    const row = backupAgeRow({
      takenAt: '2026-12-01T12:00:00.000Z',
      location: 'this device',
      nowIso: NOW,
    })
    expect(BACKUP_STALE_DAYS).toBe(7)
    expect(row.healthy).toBe(true)
    expect(row.line).toContain('2 days old')
    expect(row.line).toContain('this device')
  })

  it('calls a backup past the window stale and says what the window is', () => {
    const row = backupAgeRow({
      takenAt: '2026-11-20T12:00:00.000Z',
      location: 'the cloud',
      nowIso: NOW,
    })
    expect(row.healthy).toBe(false)
    expect(row.line).toContain('13 days old')
    expect(row.line).toContain(`${BACKUP_STALE_DAYS} days`)
  })

  it('never reads a missing backup as healthy', () => {
    const row = backupAgeRow({ takenAt: null, location: 'the cloud', nowIso: NOW })
    expect(row.healthy).toBe(false)
    expect(row.line).toContain('No backup is recorded')
  })
})
