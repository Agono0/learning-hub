/**
 * State and pure helpers for the workspace audit screen (PRM-040 to PRM-046).
 *
 * The screen reads one page at a time from `/api/admin/audit` with keyset paging, so the state
 * here is small: the filter, the pages already loaded, and the cursor for the next one. All of
 * it is plain data so the behaviour can be tested without a browser; the component only draws.
 */
import { AUDIT_PAGE_DEFAULT, summarizeValue } from '@learning-hub/core/access/index'
import { WORKSPACE_AUDIT_ACTIONS } from '@learning-hub/core/workspace'

export interface AuditRowView {
  id: number
  actor: string
  action: string
  target: string
  at: string
  oldValue: unknown
  newValue: unknown
  actorType?: string
  surface?: string
  targetTitle?: string | null
}

export interface AuditFilterState {
  actors: string[]
  actions: string[]
  target: string
  from: string
  to: string
}

export const EMPTY_AUDIT_FILTER: AuditFilterState = {
  actors: [],
  actions: [],
  target: '',
  from: '',
  to: '',
}

/** Actions the log can hold today, for the filter's picker. */
export const AUDIT_ACTION_CHOICES: readonly string[] = WORKSPACE_AUDIT_ACTIONS

export type AuditEmptyKind = 'none_in_range' | 'filters_exclude' | null

export interface AuditPage {
  rows: AuditRowView[]
  nextCursor: string | null
  empty: AuditEmptyKind
  clamped: boolean
  truncated: boolean
  canReadAll: boolean
  range: { from: string; to: string }
}

export function hasFilters(f: AuditFilterState): boolean {
  return (
    f.actors.length > 0 ||
    f.actions.length > 0 ||
    f.target.trim() !== '' ||
    f.from !== '' ||
    f.to !== ''
  )
}

export function toggleValue(list: readonly string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export interface AuditQueryInput {
  workspaceId: string
  viewerMemberId: string
  filter: AuditFilterState
  cursor?: string | null
  limit?: number
  retentionDays?: number
}

/** Query values for one page. Empty values are left out so the URL stays readable. */
export function auditQueryParams(input: AuditQueryInput): Record<string, string> {
  const out: Record<string, string> = { workspaceId: input.workspaceId }
  if (input.viewerMemberId) out.viewerMemberId = input.viewerMemberId
  const f = input.filter
  if (f.actors.length > 0) out.actors = f.actors.join(',')
  if (f.actions.length > 0) out.actions = f.actions.join(',')
  if (f.target.trim()) out.target = f.target.trim()
  if (f.from) out.from = new Date(f.from).toISOString()
  if (f.to) out.to = new Date(f.to).toISOString()
  if (input.cursor) out.cursor = input.cursor
  if (input.limit) out.limit = String(input.limit)
  if (input.retentionDays) out.retentionDays = String(input.retentionDays)
  return out
}

export function auditQuery(input: AuditQueryInput): string {
  return new URLSearchParams(auditQueryParams(input)).toString()
}

export function auditApiHref(input: AuditQueryInput): string {
  return `/api/admin/audit?${auditQuery(input)}`
}

/** Export link. The browser downloads it, so the request is a plain navigation, not a fetch. */
export function auditExportHref(
  input: Omit<AuditQueryInput, 'cursor' | 'limit'>,
  format: 'csv' | 'json',
): string {
  const p = new URLSearchParams(auditQuery({ ...input, cursor: null }))
  p.set('format', format)
  return `/api/admin/audit/export?${p.toString()}`
}

/**
 * PRM-046 rule 3: a reader who sees nothing gets an empty state, never a refusal. The wording
 * differs by why it is empty: a guest is told they are not a member, a filtered view offers to
 * clear the filters, and an untouched range says the log is empty for it.
 */
export function emptyMessageKey(
  empty: AuditEmptyKind,
  canReadAll: boolean,
  filtersActive: boolean,
): string {
  if (!canReadAll) return 'audit.empty.guest'
  if (empty === 'filters_exclude' || (empty === null && filtersActive))
    return 'audit.empty.filtered'
  return 'audit.empty.none'
}

/** `member.role.changed` reads as area `member`, verb `role changed`. */
export function actionParts(action: string): { area: string; verb: string } {
  const [area, ...rest] = action.split('.')
  return { area: area ?? action, verb: rest.join(' ').replace(/_/g, ' ') || area || action }
}

/** The before and after of one row, cut to a readable width by the core rule (PRM-042). */
export function valueDelta(row: Pick<AuditRowView, 'oldValue' | 'newValue'>): {
  before: string | null
  after: string | null
} {
  const before =
    row.oldValue === null || row.oldValue === undefined ? null : summarizeValue(row.oldValue)
  const after =
    row.newValue === null || row.newValue === undefined ? null : summarizeValue(row.newValue)
  return { before, after }
}

/** `YYYY-MM-DD` for the day the row belongs to in the reader's timezone. */
export function dayKey(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function groupRowsByDay(
  rows: readonly AuditRowView[],
  timeZone: string,
): { day: string; rows: AuditRowView[] }[] {
  const out: { day: string; rows: AuditRowView[] }[] = []
  for (const row of rows) {
    const day = dayKey(row.at, timeZone)
    const last = out[out.length - 1]
    if (last && last.day === day) last.rows.push(row)
    else out.push({ day, rows: [row] })
  }
  return out
}

/** A date as a local `datetime-local` value, the format the range inputs speak. */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** The default range the screen opens with: the retention window, ending now. */
export function defaultRange(nowMs: number, retentionDays: number): { from: string; to: string } {
  const day = 86_400_000
  return {
    from: toLocalInputValue(new Date(nowMs - retentionDays * day).toISOString()),
    to: toLocalInputValue(new Date(nowMs).toISOString()),
  }
}

/**
 * Loaded pages, newest first. A filter change starts over, and a page that arrives out of order
 * (a slow first page after a filter change) is dropped instead of being mixed in.
 */
export class AuditPager {
  private rows: AuditRowView[] = []
  private cursor: string | null = null
  private generation = 0
  readonly limit: number

  constructor(limit: number = AUDIT_PAGE_DEFAULT) {
    this.limit = Math.max(1, limit)
  }

  get loaded(): AuditRowView[] {
    return this.rows
  }

  get nextCursor(): string | null {
    return this.cursor
  }

  get canLoadMore(): boolean {
    return this.cursor !== null
  }

  /** Start a fresh sequence; any in-flight page from before is now stale. */
  reset(): number {
    this.rows = []
    this.cursor = null
    this.generation += 1
    return this.generation
  }

  current(): number {
    return this.generation
  }

  /** Append one page. Returns false when the page belongs to an earlier sequence. */
  append(page: AuditPage, generation: number): boolean {
    if (generation !== this.generation) return false
    const seen = new Set(this.rows.map((r) => r.id))
    for (const row of page.rows) if (!seen.has(row.id)) this.rows.push(row)
    this.cursor = page.nextCursor
    return true
  }
}

/** The count above the list; `+` when more pages are waiting. */
export function countLabel(rows: number, hasMore: boolean): string {
  return hasMore ? `${rows}+` : String(rows)
}
