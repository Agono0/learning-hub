/**
 * The workspace health summary (spec 15.9, RPT-001). One computed page of the rows an admin needs
 * to see, each reading a number from the source that owns it and each linking to the screen that
 * fixes it.
 *
 * Nothing here recomputes a number: the caller passes what each owning source returned, and this
 * module decides status, wording and order. That is why a summary cannot disagree with the detail
 * screen, and why a source that could not be read shows "unavailable" instead of a zero that looks
 * like health.
 *
 * The summary is computed on read and carries the time it was computed, so it cannot be stale in a
 * way the reader cannot see.
 */

const DAY_MS = 86_400_000

/** Where a row links: the screen that resolves it, never a dead end (rule 2). */
export const HEALTH_LINKS = {
  plan: '/settings/plan',
  meters: '/settings/usage',
  integrations: '/settings/integrations/deliveries',
  seats: '/settings/members',
  backup: '/settings/backup',
  retention: '/settings/retention',
} as const

/** A meter is "near" its limit at nine tenths, and that threshold is stated in the row. */
export const METER_NEAR_LIMIT_SHARE = 0.9

/** A backup older than this is a risk the owner should see named, not a healthy row. */
export const BACKUP_STALE_DAYS = 7

export type HealthStatus = 'healthy' | 'attention' | 'unavailable'

export type HealthRowId = keyof typeof HEALTH_LINKS

export interface HealthRow {
  id: HealthRowId
  status: HealthStatus
  /** The short line a reader scans. */
  label: string
  /** The number or state, already read from its owning source. */
  value: string
  /** Extra detail: an age, a count, a location. */
  detail?: string
  href: string
}

export interface MeterReading {
  name: string
  used: number
  limit: number
}

export interface WorkspaceHealthInput {
  nowMs: number
  /** Workspace-level rows are for admins only; a member sees their own meters (rule 6). */
  role: 'admin' | 'member'
  /** `null` means the source could not be read; `undefined` is treated the same way. */
  plan?: { plan: string; trialEndsAtMs?: number | null } | null
  meters?: readonly MeterReading[] | null
  integrations?: { failing: number; lastFailureAtMs: number | null } | null
  seats?: { used: number; limit: number } | null
  backup?: { atMs: number; location: string } | null
  retention?: { lastRunAtMs: number | null; pausedKinds: readonly string[] } | null
}

export interface WorkspaceHealth {
  computedAtMs: number
  rows: HealthRow[]
  /** True when any row needs attention; false when every row is healthy or unavailable. */
  needsAttention: boolean
  /** A positive statement for the empty state, never a blank panel (rule 5). */
  statement: string
}

/** Days between two instants, rounded down, for an age a person can read. */
export function ageInDays(fromMs: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - fromMs) / DAY_MS))
}

const unavailable = (id: HealthRowId, label: string): HealthRow => ({
  id,
  status: 'unavailable',
  label,
  value: 'unavailable',
  detail: 'This source could not be read just now; the rest of the page is still accurate.',
  href: HEALTH_LINKS[id],
})

function meterRow(meters: readonly MeterReading[] | null | undefined): HealthRow {
  if (meters == null) return unavailable('meters', 'Plan limits')
  const over = meters.filter((m) => m.limit > 0 && m.used >= m.limit)
  const near = meters.filter(
    (m) => m.limit > 0 && m.used < m.limit && m.used >= METER_NEAR_LIMIT_SHARE * m.limit,
  )
  const status: HealthStatus = over.length > 0 || near.length > 0 ? 'attention' : 'healthy'
  const worst = [...over, ...near][0]
  return {
    id: 'meters',
    status,
    label: 'Plan limits',
    value:
      over.length > 0
        ? `${over.length} at or over the limit`
        : near.length > 0
          ? `${near.length} close to the limit`
          : 'Every meter inside its limit',
    detail:
      worst !== undefined
        ? `${worst.name}: ${worst.used} of ${worst.limit}; "close" means ${METER_NEAR_LIMIT_SHARE * 100}% or more.`
        : undefined,
    href: HEALTH_LINKS.meters,
  }
}

function planRow(plan: WorkspaceHealthInput['plan']): HealthRow {
  if (plan == null) return unavailable('plan', 'Plan')
  const trial = plan.trialEndsAtMs ?? null
  return {
    id: 'plan',
    status: 'healthy',
    label: 'Plan',
    value: plan.plan,
    detail:
      trial === null ? undefined : `Trial ends ${new Date(trial).toISOString().slice(0, 10)}.`,
    href: HEALTH_LINKS.plan,
  }
}

function integrationsRow(
  integrations: WorkspaceHealthInput['integrations'],
  nowMs: number,
): HealthRow {
  if (integrations == null) return unavailable('integrations', 'Integrations')
  if (integrations.failing <= 0) {
    return {
      id: 'integrations',
      status: 'healthy',
      label: 'Integrations',
      value: 'No failing deliveries',
      href: HEALTH_LINKS.integrations,
    }
  }
  const last = integrations.lastFailureAtMs
  return {
    id: 'integrations',
    status: 'attention',
    label: 'Integrations',
    value: `${integrations.failing} failing ${integrations.failing === 1 ? 'delivery' : 'deliveries'}`,
    detail:
      last === null
        ? 'The last failure time was not recorded.'
        : `Last failure ${ageInDays(last, nowMs)} ${ageInDays(last, nowMs) === 1 ? 'day' : 'days'} ago.`,
    href: HEALTH_LINKS.integrations,
  }
}

function seatsRow(seats: WorkspaceHealthInput['seats']): HealthRow {
  if (seats == null) return unavailable('seats', 'Seats')
  const full = seats.limit > 0 && seats.used >= seats.limit
  return {
    id: 'seats',
    status: full ? 'attention' : 'healthy',
    label: 'Seats',
    value: `${seats.used} of ${seats.limit} in use`,
    detail: full ? 'No seat left to invite anyone.' : undefined,
    href: HEALTH_LINKS.seats,
  }
}

function backupRow(backup: WorkspaceHealthInput['backup'], nowMs: number): HealthRow {
  if (backup == null) return unavailable('backup', 'Backup')
  const age = ageInDays(backup.atMs, nowMs)
  const stale = age > BACKUP_STALE_DAYS
  return {
    id: 'backup',
    status: stale ? 'attention' : 'healthy',
    label: 'Backup',
    // An old backup is a risk, so its age and its location are both named (rule 8).
    value: `${age} ${age === 1 ? 'day' : 'days'} old`,
    detail: `Stored in ${backup.location}.${stale ? ` Older than ${BACKUP_STALE_DAYS} days.` : ''}`,
    href: HEALTH_LINKS.backup,
  }
}

function retentionRow(retention: WorkspaceHealthInput['retention'], nowMs: number): HealthRow {
  if (retention == null) return unavailable('retention', 'Retention')
  const paused = retention.pausedKinds.length > 0
  const last = retention.lastRunAtMs
  return {
    id: 'retention',
    status: paused ? 'attention' : 'healthy',
    label: 'Retention',
    value: paused
      ? `${retention.pausedKinds.length} ${retention.pausedKinds.length === 1 ? 'kind' : 'kinds'} paused`
      : 'Last run finished',
    detail: paused
      ? `Paused because one pass would delete too much: ${retention.pausedKinds.join(', ')}.`
      : last === null
        ? 'No run has been recorded yet.'
        : `Last run ${ageInDays(last, nowMs)} ${ageInDays(last, nowMs) === 1 ? 'day' : 'days'} ago.`,
    href: HEALTH_LINKS.retention,
  }
}

/**
 * Build the health summary. Every row is present in the same order every time, healthy rows
 * included, so the page has a stable shape and a missing row always means "not for you" rather
 * than "nothing to say" (rule 9).
 *
 * A member gets only their own meters (rule 6): the workspace-level rows are not theirs to see.
 */
export function workspaceHealth(input: WorkspaceHealthInput): WorkspaceHealth {
  const rows: HealthRow[] =
    input.role === 'member'
      ? [meterRow(input.meters)]
      : [
          planRow(input.plan),
          meterRow(input.meters),
          integrationsRow(input.integrations, input.nowMs),
          seatsRow(input.seats),
          backupRow(input.backup, input.nowMs),
          retentionRow(input.retention, input.nowMs),
        ]
  const needsAttention = rows.some((row) => row.status === 'attention')
  const unreadable = rows.filter((row) => row.status === 'unavailable').length
  const statement = needsAttention
    ? `${rows.filter((row) => row.status === 'attention').length} of ${rows.length} rows need attention.`
    : unreadable > 0
      ? `Nothing needs attention. ${unreadable} ${unreadable === 1 ? 'source' : 'sources'} could not be read, so ${unreadable === 1 ? 'that row is' : 'those rows are'} unknown rather than healthy.`
      : 'Nothing needs attention.'
  return { computedAtMs: input.nowMs, rows, needsAttention, statement }
}
