/**
 * Local link index and reconciliation (spec KNW-246).
 *
 * A device keeps an index for the pages it has, so backlinks and mentions work
 * offline. On reconnect the server rows for changed pages replace the local
 * rows rather than merging, so a divergence cannot double a link.
 */
import { rowKey, type IndexRow } from './storage'

/** A local row, marked while it is waiting to be confirmed by the server. */
export interface LocalRow extends IndexRow {
  pendingSync: boolean
}

export interface LocalIndex {
  workspaceId: string
  builtAt: number
  /** True for a workspace that never sends its index to a server. */
  localOnly: boolean
  rows: readonly LocalRow[]
  /** Pages present on the device. */
  pageIds: readonly string[]
}

/** A local index older than this refreshes the changed pages before serving. */
export const LOCAL_REFRESH_AFTER_DAYS = 7

export function createLocalIndex(input: {
  workspaceId: string
  at: number
  localOnly?: boolean
  rows?: readonly LocalRow[]
  pageIds?: readonly string[]
}): LocalIndex {
  return {
    workspaceId: input.workspaceId,
    builtAt: input.at,
    localOnly: input.localOnly ?? false,
    rows: input.rows ?? [],
    pageIds: input.pageIds ?? [],
  }
}

export interface LocalReport {
  indexed: number
  unavailable: number
  key: string
  params: { indexed: number; unavailable: number }
}

/** Offline: how many pages are indexed locally and how many are not available. */
export function localReport(input: {
  local: LocalIndex
  totalPages: number
  online: boolean
}): LocalReport {
  const indexed = new Set(input.local.rows.map((row) => row.pageId)).size
  const unavailable = input.online ? 0 : Math.max(0, input.totalPages - input.local.pageIds.length)
  return {
    indexed,
    unavailable,
    key: input.online ? 'index.local.report-online' : 'index.local.report-offline',
    params: { indexed, unavailable },
  }
}

/** A link added offline is indexed locally at once and marked pending sync. */
export function addOfflineLink(local: LocalIndex, row: IndexRow): LocalIndex {
  const key = rowKey(row)
  const rows = local.rows.filter((existing) => rowKey(existing) !== key)
  return { ...local, rows: [...rows, { ...row, pendingSync: true }] }
}

/** Rows the device still has to confirm with the server. */
export function pendingRows(local: LocalIndex): LocalRow[] {
  return local.rows.filter((row) => row.pendingSync)
}

/** True when the local index is old enough that a report must refresh first. */
export function needsRefresh(local: LocalIndex, now: number): boolean {
  return now - local.builtAt > LOCAL_REFRESH_AFTER_DAYS * 24 * 60 * 60 * 1000
}

/** A local only workspace never sends its index anywhere. */
export function canSync(local: LocalIndex): boolean {
  return !local.localOnly
}

export interface ReconcileResult {
  rows: LocalRow[]
  replaced: number
  /** Local rows a server row replaced, kept for diagnostics. */
  conflicts: LocalRow[]
}

/**
 * On reconnect, server rows for changed pages replace the local rows for those
 * pages. Rows for pages that did not change stay, and a local row that a server
 * row replaced is recorded so a wrong local parse stays visible.
 */
export function reconcile(input: {
  local: LocalIndex
  serverRows: readonly IndexRow[]
  changedPageIds: readonly string[]
}): ReconcileResult {
  const changed = new Set(input.changedPageIds)
  const serverForChanged = input.serverRows.filter((row) => changed.has(row.pageId))
  const serverKeys = new Set(serverForChanged.map((row) => rowKey(row)))
  const kept = input.local.rows.filter((row) => !changed.has(row.pageId))
  const conflicts = input.local.rows.filter(
    (row) => changed.has(row.pageId) && serverKeys.has(rowKey(row)),
  )
  return {
    rows: [...kept, ...serverForChanged.map((row) => ({ ...row, pendingSync: false }))],
    replaced: serverForChanged.length,
    conflicts,
  }
}

/** Offline counts are labelled local, so a local number is never read as a server number. */
export function countLabel(online: boolean): { key: string } {
  return { key: online ? 'index.count.server' : 'index.count.local' }
}

/** The line shown when a report refreshed an old local index before serving. */
export function refreshLine(pages: number): { key: string; params: { pages: number } } {
  return { key: 'index.local.refreshed', params: { pages } }
}

/** Diagnostics wording for a local only workspace. */
export function localOnlyNote(): { key: string } {
  return { key: 'index.local.only' }
}
