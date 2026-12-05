/**
 * A workspace health summary (RPT-001, spec 15.09).
 *
 * Numbers read from their owning sources, each row linking the screen that resolves
 * it, and an honest "unavailable" when a source cannot be read.
 *
 * The rules this module holds:
 *
 * - Every number is read from its owning source, so the summary cannot disagree with
 *   the detail screen (rule 1), and each row links that screen (rule 2).
 * - A source that cannot be read shows unavailable for that row and does not fail
 *   the page (rule 3).
 * - The summary is computed on read and states when (rule 4), an empty state is a
 *   positive statement (rule 5), and only an admin sees the workspace rows (rule 6).
 * - A failing webhook row carries the failure count, the last failure time and the
 *   delivery log link (rule 7), a backup row names its age and location (rule 8), and
 *   a healthy row is shown as healthy rather than omitted (rule 9).
 */

export const HEALTH_ROWS = [
  'plan_and_trial',
  'meters',
  'retention',
  'webhooks',
  'backup',
  'members',
] as const
export type HealthRowKey = (typeof HEALTH_ROWS)[number]

export type RowState = 'healthy' | 'attention' | 'unavailable'

export interface HealthRow {
  key: HealthRowKey
  title: string
  state: RowState
  line: string
  link: string
}

export const HEALTH_EMPTY_STATE = 'Nothing needs attention.'

/** RPT-001: the page, computed from readings that each come from their own source. */
export function healthSummary(input: {
  computedAt: string
  viewerIsAdmin: boolean
  readings: readonly {
    key: HealthRowKey
    ok: boolean
    healthy: boolean
    line: string
  }[]
}): { rows: HealthRow[]; computedAt: string; emptyState: string; statement: string } {
  if (!input.viewerIsAdmin) {
    return {
      rows: [],
      computedAt: input.computedAt,
      emptyState: HEALTH_EMPTY_STATE,
      statement: 'This summary is for workspace admins. Your own meters are on the usage screen.',
    }
  }
  const rows = HEALTH_ROWS.map((key) => {
    const reading = input.readings.find((r) => r.key === key)
    const link = rowLink(key)
    if (!reading || !reading.ok) {
      return {
        key,
        title: rowTitle(key),
        state: 'unavailable' as RowState,
        line: 'This source could not be read.',
        link,
      }
    }
    return {
      key,
      title: rowTitle(key),
      state: (reading.healthy ? 'healthy' : 'attention') as RowState,
      line: reading.line,
      link,
    }
  })
  return {
    rows,
    computedAt: input.computedAt,
    emptyState: HEALTH_EMPTY_STATE,
    statement: `Computed at ${input.computedAt} from the screens that own each number.`,
  }
}

function rowTitle(key: HealthRowKey): string {
  switch (key) {
    case 'plan_and_trial':
      return 'Plan and trial'
    case 'meters':
      return 'Meters'
    case 'retention':
      return 'Retention'
    case 'webhooks':
      return 'Webhooks'
    case 'backup':
      return 'Last backup'
    case 'members':
      return 'Members'
  }
}

function rowLink(key: HealthRowKey): string {
  switch (key) {
    case 'plan_and_trial':
      return '/settings/plan'
    case 'meters':
      return '/settings/usage'
    case 'retention':
      return '/settings/retention'
    case 'webhooks':
      return '/settings/webhooks/deliveries'
    case 'backup':
      return '/settings/backups'
    case 'members':
      return '/settings/members'
  }
}

/** RPT-001 rules 7 and 8: the two rows whose content the spec spells out. */
export function webhookRow(input: { failures: number; lastFailureAt: string | null }): {
  healthy: boolean
  line: string
} {
  if (input.failures === 0) return { healthy: true, line: 'Every recent delivery succeeded.' }
  return {
    healthy: false,
    line: `${input.failures} deliveries failed, the last at ${input.lastFailureAt ?? 'an unrecorded time'}. The delivery log has the responses.`,
  }
}

export function backupRow(input: { takenAt: string | null; location: string; nowIso: string }): {
  healthy: boolean
  line: string
} {
  if (!input.takenAt) {
    return { healthy: false, line: 'No backup is recorded for this workspace yet.' }
  }
  const hours = Math.floor((Date.parse(input.nowIso) - Date.parse(input.takenAt)) / 3_600_000)
  return {
    healthy: hours <= 36,
    line: `The last backup was ${hours} hours old, stored in ${input.location}.`,
  }
}

/**
 * RPT-001 rule 1, the meter row: a meter at nine tenths of its limit or more is worth a person's
 * attention, and the row says which share counts as close rather than leaving the reader to guess.
 * A source that could not be read is `null` and says so, never a zero that looks healthy.
 */
export const METER_NEAR_LIMIT_SHARE = 0.9

/** A backup older than this many days is a risk the owner should see named, not a healthy row. */
export const BACKUP_STALE_DAYS = 7

/** Whole days between two instants, rounded down, for an age a person can read. */
export function ageInDays(fromIso: string, nowIso: string): number {
  const from = Date.parse(fromIso)
  const now = Date.parse(nowIso)
  if (Number.isNaN(from) || Number.isNaN(now)) return 0
  return Math.max(0, Math.floor((now - from) / 86_400_000))
}

/** The meters reading: over the limit, close to it, or every meter inside it. */
export function metersRow(
  meters: readonly { name: string; used: number; limit: number }[] | null,
): { healthy: boolean; line: string } {
  if (meters === null) {
    return { healthy: false, line: 'The usage meters could not be read.' }
  }
  const over = meters.filter((m) => m.limit > 0 && m.used >= m.limit)
  const near = meters.filter(
    (m) => m.limit > 0 && m.used < m.limit && m.used >= METER_NEAR_LIMIT_SHARE * m.limit,
  )
  const worst = [...over, ...near][0]
  if (worst !== undefined) {
    const what = over.length > 0 ? 'at or over the limit' : 'close to the limit'
    return {
      healthy: false,
      line: `${worst.name} is ${what} at ${worst.used} of ${worst.limit}; close means ${METER_NEAR_LIMIT_SHARE * 100}% or more.`,
    }
  }
  return { healthy: true, line: 'Every meter is inside its limit.' }
}

/** The backup reading, with the age in whole days rather than hours. */
export function backupAgeRow(input: { takenAt: string | null; location: string; nowIso: string }): {
  healthy: boolean
  line: string
} {
  if (input.takenAt === null) {
    return { healthy: false, line: 'No backup is recorded for this workspace yet.' }
  }
  const days = ageInDays(input.takenAt, input.nowIso)
  if (days > BACKUP_STALE_DAYS) {
    return {
      healthy: false,
      line: `The last backup was ${days} days old, stored in ${input.location}; anything past ${BACKUP_STALE_DAYS} days is stale.`,
    }
  }
  return {
    healthy: true,
    line: `The last backup was ${days} days old, stored in ${input.location}.`,
  }
}
