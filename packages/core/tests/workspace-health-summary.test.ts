import { describe, expect, it } from 'vitest'
import {
  BACKUP_STALE_DAYS,
  HEALTH_LINKS,
  METER_NEAR_LIMIT_SHARE,
  ageInDays,
  workspaceHealth,
  type WorkspaceHealthInput,
} from '../src/reporting/health'

const NOW = Date.UTC(2026, 11, 2, 0, 0, 0)
const DAY = 86_400_000

const healthy = (over: Partial<WorkspaceHealthInput> = {}): WorkspaceHealthInput => ({
  nowMs: NOW,
  role: 'admin',
  plan: { plan: 'Team', trialEndsAtMs: null },
  meters: [{ name: 'notes', used: 10, limit: 100 }],
  integrations: { failing: 0, lastFailureAtMs: null },
  seats: { used: 2, limit: 5 },
  backup: { atMs: NOW - 1 * DAY, location: 'eu-west-1' },
  retention: { lastRunAtMs: NOW - 2 * DAY, pausedKinds: [] },
  ...over,
})

const row = (plan: ReturnType<typeof workspaceHealth>, id: keyof typeof HEALTH_LINKS) =>
  plan.rows.find((r) => r.id === id)!

describe('the workspace health summary', () => {
  it('shows every row in the same order when nothing needs attention', () => {
    const health = workspaceHealth(healthy())
    expect(health.rows.map((r) => r.id)).toEqual([
      'plan',
      'meters',
      'integrations',
      'seats',
      'backup',
      'retention',
    ])
    expect(health.rows.every((r) => r.status === 'healthy')).toBe(true)
    expect(health.needsAttention).toBe(false)
    expect(health.statement).toBe('Nothing needs attention.')
    expect(health.computedAtMs).toBe(NOW)
    for (const r of health.rows) expect(r.href).toBe(HEALTH_LINKS[r.id])
  })

  it('says "unavailable" for a source that could not be read, without failing the page', () => {
    const health = workspaceHealth(healthy({ plan: null, backup: null }))
    expect(health.rows).toHaveLength(6)
    expect(row(health, 'plan').status).toBe('unavailable')
    expect(row(health, 'plan').value).toBe('unavailable')
    expect(row(health, 'plan').href).toBe(HEALTH_LINKS.plan)
    expect(row(health, 'backup').status).toBe('unavailable')
    // The rows that could be read keep their real numbers.
    expect(row(health, 'seats').value).toBe('2 of 5 in use')
    expect(health.needsAttention).toBe(false)
    expect(health.statement).toContain('2 sources could not be read')
    expect(health.statement).toContain('unknown rather than healthy')
  })

  it('shows unavailable for an unreadable meter source without failing the page', () => {
    const health = workspaceHealth(healthy({ meters: null }))
    expect(health.rows).toHaveLength(6)
    expect(row(health, 'meters').status).toBe('unavailable')
    expect(row(health, 'meters').value).toBe('unavailable')
    expect(row(health, 'meters').href).toBe(HEALTH_LINKS.meters)
    // The rows that could be read still carry their real numbers.
    expect(row(health, 'seats').value).toBe('2 of 5 in use')
    expect(health.statement).toContain('1 source could not be read')
  })

  it('shows a meter at the near-limit share as attention and one below it as healthy', () => {
    const atShare = workspaceHealth(
      healthy({ meters: [{ name: 'notes', used: METER_NEAR_LIMIT_SHARE * 100, limit: 100 }] }),
    )
    expect(row(atShare, 'meters').status).toBe('attention')
    expect(row(atShare, 'meters').value).toBe('1 close to the limit')
    expect(row(atShare, 'meters').detail).toContain('notes: 90 of 100')

    const below = workspaceHealth(
      healthy({ meters: [{ name: 'notes', used: METER_NEAR_LIMIT_SHARE * 100 - 1, limit: 100 }] }),
    )
    expect(row(below, 'meters').status).toBe('healthy')
    expect(row(below, 'meters').value).toBe('Every meter inside its limit')

    const over = workspaceHealth(healthy({ meters: [{ name: 'notes', used: 100, limit: 100 }] }))
    expect(row(over, 'meters').status).toBe('attention')
    expect(row(over, 'meters').value).toBe('1 at or over the limit')
  })

  it('names the failing delivery count and how long ago the last failure was', () => {
    const health = workspaceHealth(
      healthy({ integrations: { failing: 3, lastFailureAtMs: NOW - 3 * DAY } }),
    )
    const integrations = row(health, 'integrations')
    expect(integrations.status).toBe('attention')
    expect(integrations.value).toBe('3 failing deliveries')
    expect(integrations.detail).toBe('Last failure 3 days ago.')
    expect(integrations.href).toBe(HEALTH_LINKS.integrations)
  })

  it('flags a full seat count and an old backup, naming the backup age and location', () => {
    const health = workspaceHealth(
      healthy({
        seats: { used: 5, limit: 5 },
        backup: { atMs: NOW - (BACKUP_STALE_DAYS + 1) * DAY, location: 'eu-west-1' },
      }),
    )
    expect(row(health, 'seats').status).toBe('attention')
    expect(row(health, 'seats').detail).toBe('No seat left to invite anyone.')
    const backup = row(health, 'backup')
    expect(backup.status).toBe('attention')
    expect(backup.value).toBe(`${BACKUP_STALE_DAYS + 1} days old`)
    expect(backup.detail).toContain('eu-west-1')
    expect(backup.detail).toContain(`Older than ${BACKUP_STALE_DAYS} days.`)
  })

  it('flags a paused retention kind and says which one', () => {
    const health = workspaceHealth(
      healthy({ retention: { lastRunAtMs: NOW - DAY, pausedKinds: ['notification_logs'] } }),
    )
    const retention = row(health, 'retention')
    expect(retention.status).toBe('attention')
    expect(retention.value).toBe('1 kind paused')
    expect(retention.detail).toContain('notification_logs')
  })

  it('counts the rows that need attention in the statement', () => {
    const health = workspaceHealth(
      healthy({
        meters: [{ name: 'notes', used: 100, limit: 100 }],
        seats: { used: 5, limit: 5 },
      }),
    )
    expect(health.needsAttention).toBe(true)
    expect(health.statement).toBe('2 of 6 rows need attention.')
  })

  it('shows a member only their own meters, never the workspace-level rows', () => {
    const health = workspaceHealth(
      healthy({ role: 'member', meters: [{ name: 'notes', used: 5, limit: 10 }] }),
    )
    expect(health.rows.map((r) => r.id)).toEqual(['meters'])
    expect(row(health, 'meters').value).toBe('Every meter inside its limit')
    // A member's own meters still turn to attention when they are the one near a limit.
    const tight = workspaceHealth(
      healthy({ role: 'member', meters: [{ name: 'notes', used: 10, limit: 10 }] }),
    )
    expect(row(tight, 'meters').status).toBe('attention')
  })

  it('treats an empty meter list as healthy rather than unavailable', () => {
    const health = workspaceHealth(healthy({ meters: [] }))
    expect(row(health, 'meters').status).toBe('healthy')
    expect(row(health, 'meters').value).toBe('Every meter inside its limit')
  })

  it('reads an age in whole days and never goes negative', () => {
    expect(ageInDays(NOW - 3 * DAY, NOW)).toBe(3)
    expect(ageInDays(NOW - DAY / 2, NOW)).toBe(0)
    expect(ageInDays(NOW + DAY, NOW)).toBe(0)
  })
})
