/**
 * Learning HUB: the activity log (HIS-029). Append-only, closed action codes,
 * no full text content, summaries built at render time so an entry reads
 * correctly in Arabic and English, and union merge between devices.
 */

export const ACTION_CODES = [
  'page.create',
  'page.delete',
  'page.restore',
  'member.invite',
  'member.remove',
  'role.change',
  'review.approved',
  'key.rotated',
  'history.restored',
  'trash.purged',
  'trash.emptied',
  'import.completed',
  'export.created',
] as const
export type ActionCode = (typeof ACTION_CODES)[number]

export const LOG_RETENTION_DAYS = 90
const DAY_MS = 24 * 60 * 60 * 1000

export interface ActivityEntry {
  id: string
  actorId: string
  actionCode: ActionCode
  targetType: string
  targetId: string
  pageId?: string
  /** Counts and ids only. Never page text, comment bodies or file contents. */
  metaJson: Record<string, string | number | boolean | null>
  createdAt: number
}

/** Keys that would carry content are refused, so a log can never hold a body. */
const CONTENT_KEYS = /^(text|body|content|comment|title|html|markdown|file)$/i
export const MAX_META_VALUE = 200

export type EntryError =
  'unknown_action' | 'content_in_meta' | 'meta_value_too_long' | 'missing_actor'

export function validateEntry(e: {
  actorId: string
  actionCode: string
  metaJson: Record<string, unknown>
}): EntryError | null {
  if (!e.actorId) return 'missing_actor'
  if (!(ACTION_CODES as readonly string[]).includes(e.actionCode)) return 'unknown_action'
  for (const [k, v] of Object.entries(e.metaJson)) {
    if (CONTENT_KEYS.test(k)) return 'content_in_meta'
    if (typeof v === 'string' && v.length > MAX_META_VALUE) return 'meta_value_too_long'
  }
  return null
}

/** The translation key for an action. A new code needs its key in the same change. */
export function labelKey(code: ActionCode): string {
  return `activity.${code}`
}

/** A summary is a key plus parameters. The locale turns it into words at render time. */
export function summaryFor(e: ActivityEntry): {
  key: string
  params: Record<string, string | number | boolean | null>
} {
  return { key: labelKey(e.actionCode), params: { ...e.metaJson, target: e.targetId } }
}

export interface Viewer {
  userId: string
  isOwnerOrAdmin: boolean
  /** Pages this viewer can read. */
  readablePages: ReadonlySet<string>
}

export type LogView =
  | { kind: 'workspace' }
  | { kind: 'page'; pageId: string }
  | { kind: 'member'; memberId: string }
  | { kind: 'mine' }

/** Workspace and member views need owner or admin. Others see their own actions and pages they can read. */
export function canOpenView(v: Viewer, view: LogView): boolean {
  if (view.kind === 'workspace' || view.kind === 'member') return v.isOwnerOrAdmin
  if (view.kind === 'page') return v.isOwnerOrAdmin || v.readablePages.has(view.pageId)
  return true
}

/** Each view is a filter over one store, never a separate store. */
export function filterView(
  entries: readonly ActivityEntry[],
  view: LogView,
  viewer: Viewer,
): ActivityEntry[] {
  if (!canOpenView(viewer, view)) return []
  const out =
    view.kind === 'workspace'
      ? entries
      : view.kind === 'page'
        ? entries.filter((e) => e.pageId === view.pageId)
        : view.kind === 'member'
          ? entries.filter((e) => e.actorId === view.memberId)
          : entries.filter((e) => e.actorId === viewer.userId)
  return [...out].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
}

/** Purge drops whole days. A partial day is kept. */
export function purgeBefore(nowMs: number): number {
  const cutoff = nowMs - LOG_RETENTION_DAYS * DAY_MS
  return Math.floor(cutoff / DAY_MS) * DAY_MS
}

export function applyPurge(entries: readonly ActivityEntry[], nowMs: number): ActivityEntry[] {
  const cut = purgeBefore(nowMs)
  return entries.filter((e) => e.createdAt >= cut)
}

/** Devices merge by union on the entry id. Nothing is edited or removed. */
export function mergeLogs(
  a: readonly ActivityEntry[],
  b: readonly ActivityEntry[],
): ActivityEntry[] {
  const byId = new Map<string, ActivityEntry>()
  for (const e of [...a, ...b]) if (!byId.has(e.id)) byId.set(e.id, e)
  return [...byId.values()].sort((x, y) => x.createdAt - y.createdAt || x.id.localeCompare(y.id))
}

function csvCell(v: string | number): string {
  const s = String(v)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Admin CSV: ids and timestamps only, never comment bodies, page text or file contents. */
export function exportCsv(entries: readonly ActivityEntry[]): string {
  const rows = [
    ['id', 'created_at', 'actor_id', 'action_code', 'target_type', 'target_id', 'page_id'],
  ]
  for (const e of entries) {
    rows.push([
      e.id,
      new Date(e.createdAt).toISOString(),
      e.actorId,
      e.actionCode,
      e.targetType,
      e.targetId,
      e.pageId ?? '',
    ])
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n'
}
