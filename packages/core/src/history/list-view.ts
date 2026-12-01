/**
 * View logic for the version list, compare view and restore dialog (spec PGS-330
 * to PGS-335). AS-BUILT: snapshots, `diffVersions` and `planRetention` exist in
 * this folder and are not rebuilt. The pin limit stays at MAX_PINS (20) from
 * retention.ts; the spec's 25 named versions was a labeled proposal and is not
 * adopted here. Pure: the caller passes the clock and the viewer's day cutter.
 */
import type { VersionDiff, DiffEntry } from './diff'
import { documentOrder, type StoredBlock } from './snapshots'

/** Versions load 30 at a time (PGS-330 rule 4). */
export const VERSION_PAGE_SIZE = 30
/** Author names shown before an overflow count (PGS-334 rule 7). */
export const AUTHOR_NAMES_SHOWN = 3
/** A comparison larger than this runs in a worker with a notice (PGS-331 rule 7, proposal). */
export const WORKER_DIFF_BLOCKS = 1000

export interface VersionRow {
  version: number
  createdAt: number
  name?: string | null
  reason: 'save' | 'restore' | 'baseline'
  authors: string[]
  changedBlocks: number
}

export interface DayGroup {
  /** YYYY-MM-DD in the viewer's day. */
  day: string
  rows: VersionRow[]
  count: number
}

/** Group by the viewer's local day, newest first (PGS-330 rule 2). `dayOf` cuts a time into a day key. */
export function groupByDay<T extends { version: number; createdAt: number }>(
  rows: readonly T[],
  dayOf: (t: number) => string,
): { day: string; rows: T[]; count: number }[] {
  const groups = new Map<string, T[]>()
  for (const r of [...rows].sort((a, b) => b.version - a.version)) {
    const d = dayOf(r.createdAt)
    groups.set(d, [...(groups.get(d) ?? []), r])
  }
  return [...groups].map(([day, rs]) => ({ day, rows: rs, count: rs.length }))
}

/** One page of the list plus whether a Load more action is needed. */
export function pageOfVersions<T>(
  rows: readonly T[],
  loaded: number,
): { rows: T[]; hasMore: boolean } {
  return {
    rows: rows.slice(0, loaded + VERSION_PAGE_SIZE),
    hasMore: rows.length > loaded + VERSION_PAGE_SIZE,
  }
}

/** The newest version is labelled Current and has no restore action (PGS-330 rule 5). */
export function isCurrent(version: number, newest: number): boolean {
  return version === newest
}

export type ListRight = 'none' | 'read' | 'restore'

/** View only cannot open the list; comment can read; edit can restore (PGS-330 rule 7). */
export function versionListRight(role: 'view' | 'comment' | 'edit' | 'manage' | 'full'): ListRight {
  if (role === 'view') return 'none'
  if (role === 'comment') return 'read'
  return 'restore'
}

/** Summary keys come from a fixed catalog (PGS-335 rule 8). Numbers fill the text. */
export type SummaryKind =
  'blocks-changed' | 'renamed' | 'moved' | 'duplicated' | 'converted' | 'restored' | 'named'

export function summaryKey(kind: SummaryKind): string {
  return `history.summary.${kind}`
}

export function summaryFor(row: VersionRow): { key: string; count?: number } {
  if (row.name) return { key: summaryKey('named') }
  if (row.reason === 'restore') return { key: summaryKey('restored') }
  return { key: summaryKey('blocks-changed'), count: row.changedBlocks }
}

export interface AuthorDisplay {
  /** Names shown, then `overflow` more in the tooltip. */
  shown: string[]
  overflow: number
  rest: string[]
}

/** Cap at 3 names with an overflow count and the rest for the tooltip (PGS-334 rule 7). */
export function authorDisplay(authors: readonly string[]): AuthorDisplay {
  const unique = [...new Set(authors)]
  return {
    shown: unique.slice(0, AUTHOR_NAMES_SHOWN),
    overflow: Math.max(0, unique.length - AUTHOR_NAMES_SHOWN),
    rest: unique.slice(AUTHOR_NAMES_SHOWN),
  }
}

export type AuthorKind = 'person' | 'guest' | 'removed' | 'source' | 'hidden'

/**
 * How one author is labelled (PGS-334). A source such as Import is never shown
 * as a person. A hidden name shows Someone. A guest shows Guest plus the name
 * only when the viewer may see it.
 */
export function authorLabel(a: {
  kind: 'person' | 'guest' | 'removed' | 'source'
  name: string
  hideName?: boolean
  viewerMaySeeGuest?: boolean
}): { kind: AuthorKind; text: string; muted: boolean } {
  if (a.hideName) return { kind: 'hidden', text: 'Someone', muted: false }
  if (a.kind === 'source') return { kind: 'source', text: a.name, muted: false }
  if (a.kind === 'removed') return { kind: 'removed', text: a.name, muted: true }
  if (a.kind === 'guest')
    return { kind: 'guest', text: a.viewerMaySeeGuest ? `Guest ${a.name}` : 'Guest', muted: false }
  return { kind: 'person', text: a.name, muted: false }
}

// ------------------------------------------------------------ compare view

export interface ChangeMark {
  id: string
  kind: 'added' | 'removed' | 'changed' | 'moved'
  /** Text label shown with the icon, so a mark is never color only (PGS-331 rule 2). */
  label: 'Added' | 'Removed' | 'Changed' | 'Moved'
  entry: DiffEntry
}

const LABEL = { added: 'Added', removed: 'Removed', changed: 'Changed', moved: 'Moved' } as const

/** All marks in document order of the newer version, removed blocks after their neighbours' position. */
export function changeMarks(diff: VersionDiff, newerOrder: readonly string[]): ChangeMark[] {
  const rank = new Map(newerOrder.map((id, i) => [id, i]))
  const all: ChangeMark[] = []
  const push = (kind: ChangeMark['kind'], entries: DiffEntry[]) => {
    for (const entry of entries) all.push({ id: entry.id, kind, label: LABEL[kind], entry })
  }
  push('added', diff.added)
  push('changed', diff.changed)
  push('moved', diff.moved)
  push('removed', diff.removed)
  return all.sort(
    (a, b) =>
      (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || a.id.localeCompare(b.id),
  )
}

/** "3 of 12" position text and wrap around for next and previous (PGS-331 rule 3). */
export function stepChange(
  index: number,
  total: number,
  dir: 'next' | 'previous',
): { index: number; label: string; wrapped: boolean } {
  if (total === 0) return { index: -1, label: '0 of 0', wrapped: false }
  const raw = dir === 'next' ? index + 1 : index - 1
  const wrapped = raw < 0 || raw >= total
  const i = (raw + total) % total
  return { index: i, label: `${i + 1} of ${total}`, wrapped }
}

/** Hide unchanged blocks and say how many are hidden (PGS-331 rule 4). */
export function hiddenUnchanged(diff: VersionDiff): number {
  return diff.unchanged
}

export function isNoChange(diff: VersionDiff): boolean {
  return !diff.added.length && !diff.removed.length && !diff.changed.length && !diff.moved.length
}

/** Property changes listed before the body with old and new values (PGS-331 rule 5). */
export function propertyChanges(
  older: Record<string, unknown>,
  newer: Record<string, unknown>,
): { key: string; before: unknown; after: unknown }[] {
  const keys = [...new Set([...Object.keys(older), ...Object.keys(newer)])].sort()
  return keys
    .filter((k) => JSON.stringify(older[k]) !== JSON.stringify(newer[k]))
    .map((key) => ({ key, before: older[key], after: newer[key] }))
}

/** True when the compare should run in a worker with a may take a moment notice. */
export function needsWorker(olderBlocks: number, newerBlocks: number): boolean {
  return (
    Math.abs(newerBlocks - olderBlocks) > WORKER_DIFF_BLOCKS ||
    Math.max(olderBlocks, newerBlocks) > WORKER_DIFF_BLOCKS * 5
  )
}

// ----------------------------------------------------------------- restore

export type RestoreRefusal = 'no-edit-right' | 'page-locked' | 'version-gone' | 'is-current'

/** Restore whole page needs edit rights, an unlocked page and an existing older version (PGS-332). */
export function canRestorePage(input: {
  canEdit: boolean
  locked: boolean
  versionExists: boolean
  isCurrent: boolean
}): { ok: true } | { ok: false; reason: RestoreRefusal } {
  if (!input.canEdit) return { ok: false, reason: 'no-edit-right' }
  if (input.locked) return { ok: false, reason: 'page-locked' }
  if (!input.versionExists) return { ok: false, reason: 'version-gone' }
  if (input.isCurrent) return { ok: false, reason: 'is-current' }
  return { ok: true }
}

/** Count of blocks a whole page restore changes, for the confirm dialog (PGS-332 rule 5). */
export function restoreImpact(diff: VersionDiff): number {
  const ids = new Set<string>()
  for (const e of [...diff.added, ...diff.removed, ...diff.changed, ...diff.moved]) ids.add(e.id)
  return ids.size
}

/**
 * Where a deleted block returns (PGS-332 rule 4): after its old previous sibling
 * if that sibling still exists, else before its old next sibling, else at the end.
 */
export function restorePosition(
  old: readonly StoredBlock[],
  current: readonly StoredBlock[],
  blockId: string,
): { parentId: string | null; afterId: string | null; atEnd: boolean } {
  const oldOrder = documentOrder(old.filter((b) => (b.deletedAt ?? null) === null))
  const target = oldOrder.find((b) => b.id === blockId)
  if (!target) return { parentId: null, afterId: null, atEnd: true }
  const parentId = (target.parentId as string | null | undefined) ?? null
  const siblings = oldOrder.filter(
    (b) => ((b.parentId as string | null | undefined) ?? null) === parentId,
  )
  const i = siblings.findIndex((b) => b.id === blockId)
  const live = new Set(current.filter((b) => (b.deletedAt ?? null) === null).map((b) => b.id))
  const prev = siblings
    .slice(0, i)
    .reverse()
    .find((b) => live.has(b.id))
  if (prev) return { parentId, afterId: prev.id, atEnd: false }
  const next = siblings.slice(i + 1).find((b) => live.has(b.id))
  if (next) return { parentId, afterId: null, atEnd: false }
  return { parentId, afterId: null, atEnd: true }
}

/** Restoring one block twice makes two copies, each with a source note (PGS-332 rule 3). */
export function blockCopyMark(sourceVersion: number): { sourceVersion: number; note: string } {
  return { sourceVersion, note: `Restored from version ${sourceVersion}` }
}

/** Name and note limits for named versions (PGS-333 rule 1). Pins come from retention.ts. */
export const VERSION_NAME_MAX = 80
export const VERSION_NOTE_MAX = 500

export function validateVersionName(
  name: string,
  note = '',
): { ok: true } | { ok: false; problem: 'empty' | 'name-too-long' | 'note-too-long' } {
  const n = Array.from(name.trim()).length
  if (n === 0) return { ok: false, problem: 'empty' }
  if (n > VERSION_NAME_MAX) return { ok: false, problem: 'name-too-long' }
  if (Array.from(note).length > VERSION_NOTE_MAX) return { ok: false, problem: 'note-too-long' }
  return { ok: true }
}

/** Rename allowed to the creator and managers; delete to managers only (PGS-333 rules 5 and 7). */
export function canRenameVersion(isCreator: boolean, isManager: boolean): boolean {
  return isCreator || isManager
}
export function canDeleteNamedVersion(isManager: boolean): boolean {
  return isManager
}

/** A list row previews this many changed blocks (HIS-021 rule 1). */
export const LIST_PREVIEW_BLOCKS = 3

export interface ListPreviewEntry {
  kind: 'added' | 'removed' | 'changed' | 'moved'
  id: string
  type: string
  /** The text the reader sees: the new one for an addition, the old one for a removal. */
  text: string
}

/**
 * HIS-021 rule 1: the first changed blocks of a version, for the row in the list. Additions and
 * removals come first because they are what a reader scans for; `more` says how many were left out.
 */
export function listPreview(
  diff: VersionDiff,
  limit = LIST_PREVIEW_BLOCKS,
): { entries: ListPreviewEntry[]; more: number } {
  const all: ListPreviewEntry[] = [
    ...diff.added.map((e) => ({
      kind: 'added' as const,
      id: e.id,
      type: e.type,
      text: e.after ?? '',
    })),
    ...diff.removed.map((e) => ({
      kind: 'removed' as const,
      id: e.id,
      type: e.type,
      text: e.before ?? '',
    })),
    ...diff.changed.map((e) => ({
      kind: 'changed' as const,
      id: e.id,
      type: e.type,
      text: e.after ?? e.before ?? '',
    })),
    ...diff.moved.map((e) => ({
      kind: 'moved' as const,
      id: e.id,
      type: e.type,
      text: e.after ?? '',
    })),
  ]
  return { entries: all.slice(0, Math.max(0, limit)), more: Math.max(0, all.length - limit) }
}
