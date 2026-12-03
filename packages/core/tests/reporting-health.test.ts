import { describe, expect, it } from 'vitest'
import {
  HEALTH_EMPTY_STATE,
  HEALTH_ROWS,
  backupRow,
  healthSummary,
  webhookRow,
} from '../src/reporting/health'

const readings = [
  {
    key: 'plan_and_trial' as const,
    ok: true,
    healthy: true,
    line: 'Team plan, 21 days left in the trial.',
  },
  { key: 'meters' as const, ok: true, healthy: false, line: 'cards is at 810 of 1000.' },
  { key: 'retention' as const, ok: true, healthy: true, line: 'Retention rules are set.' },
  { key: 'webhooks' as const, ok: false, healthy: false, line: '' },
  { key: 'backup' as const, ok: true, healthy: true, line: 'The last backup was 4 hours old.' },
  { key: 'members' as const, ok: true, healthy: true, line: '12 members.' },
]

describe('a workspace health summary (RPT-001)', () => {
  it('keeps a stable shape, one row per stated key, each linking its own screen', () => {
    const page = healthSummary({
      computedAt: '2026-06-01T09:00:00Z',
      viewerIsAdmin: true,
      readings,
    })
    expect(page.rows.map((r) => r.key)).toEqual([...HEALTH_ROWS])
    expect(page.rows.find((r) => r.key === 'webhooks')?.link).toBe('/settings/webhooks/deliveries')
    expect(page.statement).toContain('Computed at 2026-06-01T09:00:00Z')
  })

  it('shows an unreadable source as unavailable without failing the page', () => {
    const page = healthSummary({
      computedAt: '2026-06-01T09:00:00Z',
      viewerIsAdmin: true,
      readings,
    })
    const webhooks = page.rows.find((r) => r.key === 'webhooks')
    expect(webhooks?.state).toBe('unavailable')
    expect(page.rows).toHaveLength(HEALTH_ROWS.length)
    expect(page.emptyState).toBe(HEALTH_EMPTY_STATE)
  })

  it('shows a healthy row as healthy rather than dropping it', () => {
    const page = healthSummary({
      computedAt: '2026-06-01T09:00:00Z',
      viewerIsAdmin: true,
      readings,
    })
    expect(page.rows.find((r) => r.key === 'plan_and_trial')?.state).toBe('healthy')
    expect(page.rows.find((r) => r.key === 'meters')?.state).toBe('attention')
  })

  it('gives a member no workspace rows', () => {
    const page = healthSummary({
      computedAt: '2026-06-01T09:00:00Z',
      viewerIsAdmin: false,
      readings,
    })
    expect(page.rows).toEqual([])
    expect(page.statement).toContain('for workspace admins')
  })

  it('carries the webhook failure count and the backup age and location', () => {
    const hooks = webhookRow({ failures: 3, lastFailureAt: '2026-05-31T10:00:00Z' })
    expect(hooks.healthy).toBe(false)
    expect(hooks.line).toContain('3 deliveries failed')
    expect(hooks.line).toContain('2026-05-31T10:00:00Z')
    const backup = backupRow({
      takenAt: '2026-06-01T05:00:00Z',
      location: 'eu-central',
      nowIso: '2026-06-01T09:00:00Z',
    })
    expect(backup.healthy).toBe(true)
    expect(backup.line).toContain('4 hours old')
    expect(backup.line).toContain('eu-central')
    expect(
      backupRow({ takenAt: null, location: 'eu-central', nowIso: '2026-06-01T09:00:00Z' }).healthy,
    ).toBe(false)
  })
})
