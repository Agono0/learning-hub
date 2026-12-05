/**
 * Workspace review and licensing for library items (MKT-502, MKT-503).
 *
 * AS BUILT: the public licence list and provenance stay in online/license.ts and workspace
 * membership in workspaces/scope.ts. This module adds the admin review rules, the audit entry shape,
 * the CSV the table exports, and the workspace default licence with the rule that an author may
 * loosen it but never tighten it.
 */

import { LICENSES, type License } from './license'

export const LIBRARY_PAGE_SIZE = 50

export interface LibraryItem {
  id: string
  name: string
  authorHandle: string
  version: number
  installCount: number
  contrast: 'pass' | 'fail'
  state: 'listed' | 'unpublished'
  license: License
}

export const LIBRARY_COLUMNS = [
  'name',
  'authorHandle',
  'version',
  'installCount',
  'contrast',
  'state',
] as const
export type LibraryColumn = (typeof LIBRARY_COLUMNS)[number]

/** Rule 1: the admin list sorts by any of its columns. */
export function sortLibrary(
  items: readonly LibraryItem[],
  by: LibraryColumn,
  desc = false,
): LibraryItem[] {
  const value = (item: LibraryItem): string | number =>
    by === 'name' || by === 'authorHandle' || by === 'contrast' || by === 'state'
      ? String(item[by])
      : Number(item[by])
  const sorted = [...items].sort((a, b) => {
    const left = value(a)
    const right = value(b)
    if (typeof left === 'number' && typeof right === 'number') return left - right
    return String(left).localeCompare(String(right), 'en') || a.id.localeCompare(b.id)
  })
  return desc ? sorted.reverse() : sorted
}

export const REASON_MIN_CHARS = 10

export type UnpublishProblem = 'reason_required' | 'reason_too_short'

/** Rule 3: the reason is required and is shown to the author. */
export function unpublish(
  item: LibraryItem,
  reason: string,
): { item: LibraryItem; problem: UnpublishProblem | null } {
  const trimmed = reason.trim()
  if (trimmed.length === 0) return { item, problem: 'reason_required' }
  if (trimmed.length < REASON_MIN_CHARS) return { item, problem: 'reason_too_short' }
  return { item: { ...item, state: 'unpublished' }, problem: null }
}

export interface UnpublishEffect {
  removedFromDiscovery: true
  newInstalls: false
  /** Rule 2: an installed copy stays where it is, with a notice. */
  installedCopies: 'stay'
  noticeKey: 'library.workspace.unpublishedNotice'
}

export function unpublishEffect(): UnpublishEffect {
  return {
    removedFromDiscovery: true,
    newInstalls: false,
    installedCopies: 'stay',
    noticeKey: 'library.workspace.unpublishedNotice',
  }
}

/** Rule 6: restoring keeps the id, the versions and the usage count. */
export function restore(item: LibraryItem): LibraryItem {
  return { ...item, state: 'listed' }
}

/** Rule 5: an admin may unpublish or restore, never edit another member's design. */
export function adminMayEdit(): false {
  return false
}

export interface AuditEntry {
  actorHandle: string
  action: 'unpublish' | 'restore'
  itemId: string
  reason: string
  at: number
}

/** Rule 4: every admin action is logged with actor, time and reason. */
export function auditEntry(
  actorHandle: string,
  action: 'unpublish' | 'restore',
  itemId: string,
  reason: string,
  at: number,
): AuditEntry {
  return { actorHandle, action, itemId, reason: reason.trim(), at }
}

/** Rule 7: the export carries exactly the visible columns, so nobody exports more than they see. */
export function toCsv(items: readonly LibraryItem[]): string {
  const escape = (value: string): string =>
    /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
  const header = LIBRARY_COLUMNS.join(',')
  const rows = items.map((item) =>
    LIBRARY_COLUMNS.map((column) => escape(String(item[column]))).join(','),
  )
  return [header, ...rows].join('\n')
}

export function pageCount(items: readonly LibraryItem[]): number {
  return Math.max(1, Math.ceil(items.length / LIBRARY_PAGE_SIZE))
}

export function page(items: readonly LibraryItem[], index: number): LibraryItem[] {
  const start = Math.max(0, index) * LIBRARY_PAGE_SIZE
  return items.slice(start, start + LIBRARY_PAGE_SIZE)
}

/** Rule MKT-503.1: the workspace default licence, all rights reserved unless an admin says otherwise. */
export function workspaceDefaultLicense(chosen: License | null): License {
  return chosen !== null && LICENSES.includes(chosen) ? chosen : 'ARR'
}

export type LicenseChoiceProblem = 'more_restrictive' | 'unknown'

/** Rule MKT-503.2: an author may choose a more open licence, never a more restrictive one. */
export function authorLicenseChoice(
  workspaceDefault: License,
  chosen: License,
): { ok: boolean; problem: LicenseChoiceProblem | null } {
  if (!LICENSES.includes(chosen)) return { ok: false, problem: 'unknown' }
  const rank: Record<License, number> = { ARR: 0, 'CC-BY-SA-4.0': 1, 'CC-BY-4.0': 2, CC0: 3 }
  if (rank[chosen] < rank[workspaceDefault]) return { ok: false, problem: 'more_restrictive' }
  return { ok: true, problem: null }
}

export interface LeavingMember {
  /** Rule MKT-503.4: the design stays, and the credit stays with it. */
  staysInLibrary: true
  creditKept: true
  canUnpublish: false
  /** Rule MKT-503.5: a personal copy may leave only when the licence allows it. */
  personalCopyAllowed: boolean
}

export function leavingMember(license: License): LeavingMember {
  return {
    staysInLibrary: true,
    creditKept: true,
    canUnpublish: false,
    personalCopyAllowed: license !== 'ARR',
  }
}
