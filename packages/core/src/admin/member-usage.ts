/**
 * The per-member usage view (spec 15.38, USG-001 to USG-003).
 *
 * A management view: for each member, their count of each plan-limited quantity in the current period,
 * beside the workspace total. It reads the same meters the limits read (USG-001 rule 4), carries no other
 * column (USG-002 rule 1), is never ranked by default (rule 4) and never leaves the app in mail, a digest
 * or an automation (rule 5). Pure assembly only; the repo reads the meters and writes the read audit.
 */
import { csvQuoteCell, toCsv, withBom } from '../export/csv'
import { METERS, getMeter, type MeterSpec } from '../usage/meter'
import type { MeterWindow } from '../usage/window'

/**
 * The columns are exactly the plan-limited quantities that are counted per member, taken from the meter
 * list. A column cannot be added without a meter, and a meter needs a plan limit (USG-002 rule 2).
 */
export const MEMBER_USAGE_COLUMNS: readonly string[] = METERS.filter((m) => m.perMember).map(
  (m) => m.limitKey,
)

/** Things this view must never carry (USG-002 rule 1). A test checks the column set against this list. */
export const MEMBER_USAGE_FORBIDDEN_COLUMNS = [
  'reviews',
  'review_count',
  'streak',
  'last_active',
  'last_activity',
  'study_minutes',
  'content',
  'ip',
  'device',
] as const

/** Capability that sees every row; any other active member sees their own row only (USG-001 rule 3). */
export const MEMBER_USAGE_VIEW_ALL_CAPABILITY = 'billing.manage'

/** How long past periods stay readable. Proposal (USG-003 rule 4). */
export const MEMBER_USAGE_RETENTION_DAYS = 400

export const MEMBER_USAGE_NOTES = {
  purpose:
    'This shows who uses the plan-limited things the workspace pays for. It is not a scoreboard.',
  scope:
    'Only counts of plan-limited quantities are shown, never activity, content or time. A new column needs a plan limit.',
  reads: 'Reads of this view by owners and admins are logged in the audit log.',
  order: 'Rows are in member order, not ranked. Sorting is your choice.',
} as const

export interface MemberUsageMember {
  id: string
  displayName: string
  email: string
  role: string
  /** True when the member left; the row is kept for the period (USG-001 rule 5). */
  departed: boolean
}

export interface MemberUsageCell {
  limitKey: string
  /** Null means "not measured", never a confident zero (USE-001 rule 5). */
  count: number | null
  workspaceTotal: number | null
  unit: string
}

export interface MemberUsageRow {
  memberId: string
  displayName: string
  email: string
  role: string
  departed: boolean
  cells: MemberUsageCell[]
}

export interface MemberUsageView {
  workspaceId: string
  columns: readonly string[]
  rows: MemberUsageRow[]
  /** The period of each column and when it resets (USG-001 rule 1). Null reset for a level. */
  periods: { limitKey: string; start: string; resetsAt: string | null; timeZone: string }[]
  computedAt: string
  notes: typeof MEMBER_USAGE_NOTES
  scope: 'all' | 'self'
}

export interface MemberUsageInput {
  workspaceId: string
  viewerId: string
  viewerCanSeeAll: boolean
  members: readonly MemberUsageMember[]
  /** Stored per-member values keyed `${limitKey}:${memberId}`. */
  memberValues: ReadonlyMap<string, number>
  /** Stored workspace totals keyed by limit key. */
  totals: ReadonlyMap<string, number>
  windows: ReadonlyMap<string, MeterWindow>
  computedAt: string
}

/** Meters shown as columns, in meter-list order. */
function columnSpecs(): MeterSpec[] {
  return MEMBER_USAGE_COLUMNS.map((key) => getMeter(key)!).filter(Boolean)
}

/**
 * Build the view. Default order is the order the members come in (the member list's own order); this
 * function never sorts by count (USG-002 rule 4). A member sees their own row only (USG-001 rule 3).
 * A departed member keeps their row only when they have a stored value in the period (rule 5).
 */
export function buildMemberUsageView(input: MemberUsageInput): MemberUsageView {
  const specs = columnSpecs()
  const rows: MemberUsageRow[] = []
  for (const m of input.members) {
    if (!input.viewerCanSeeAll && m.id !== input.viewerId) continue
    const cells: MemberUsageCell[] = specs.map((spec) => ({
      limitKey: spec.limitKey,
      count: input.memberValues.get(`${spec.limitKey}:${m.id}`) ?? null,
      workspaceTotal: input.totals.get(spec.limitKey) ?? null,
      unit: spec.unit,
    }))
    if (m.departed && cells.every((c) => c.count === null)) continue
    rows.push({
      memberId: m.id,
      displayName: m.displayName,
      email: m.email,
      role: m.role,
      departed: m.departed,
      cells,
    })
  }
  const periods = specs.map((spec) => {
    const w = input.windows.get(spec.limitKey)
    if (!w) throw new Error(`member usage: no window for "${spec.limitKey}"`)
    return { limitKey: spec.limitKey, start: w.start, resetsAt: w.end, timeZone: w.timeZone }
  })
  return {
    workspaceId: input.workspaceId,
    columns: MEMBER_USAGE_COLUMNS,
    rows,
    periods,
    computedAt: input.computedAt,
    notes: MEMBER_USAGE_NOTES,
    scope: input.viewerCanSeeAll ? 'all' : 'self',
  }
}

/**
 * CSV for the view (USG-003 rule 1). Workspace, period and computed-at sit on the first lines so the file
 * stands alone; the header names are the stable meter keys, so a script never re-learns them. UTF-8 with a
 * BOM for spreadsheets (XAR-002). Same role scope as the view: `buildMemberUsageView` already filtered rows.
 */
export function memberUsageCsv(view: MemberUsageView): string {
  const meta = [
    ['workspace', view.workspaceId],
    ['computed_at_utc', view.computedAt],
    ...view.periods.map((p) => [
      `period_${p.limitKey}`,
      `${p.start} to ${p.resetsAt ?? 'no reset'} (${p.timeZone})`,
    ]),
  ]
  const columnHeader = ['member_id', 'name', 'role', 'departed', ...view.columns]
  const lines = meta.map((row) => `# ${row[0]},${csvQuoteCell(row[1])}`)
  const body = toCsv(
    columnHeader,
    view.rows.map((r) => [
      r.memberId,
      r.displayName,
      r.role,
      r.departed ? 'yes' : 'no',
      ...r.cells.map((c) => (c.count === null ? 'not measured' : c.count)),
    ]),
  )
  return withBom(`${lines.join('\r\n')}\r\n${body}`)
}

/** True when a stored period start is still inside the retention window (USG-003 rule 4). */
export function periodReadable(periodStartIso: string, nowIso: string): boolean {
  return Date.parse(nowIso) - Date.parse(periodStartIso) <= MEMBER_USAGE_RETENTION_DAYS * 86_400_000
}
