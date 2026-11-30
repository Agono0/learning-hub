/**
 * Index scope and access filtering (spec KNW-245).
 *
 * The index is per workspace and every read filters by what the viewer can see,
 * so an index row never becomes a way to learn that a page exists. Access is
 * applied at read time, not at write time, so a permission change takes effect
 * on the next read without a rebuild.
 */
import type { IndexRow } from './storage'

export interface Viewer {
  userId: string
  /** True when the viewer may read this page. */
  canRead: (pageId: string) => boolean
  /** True when the viewer is a member of this workspace. */
  memberOf: (workspaceId: string) => boolean
}

export type WorkspaceAccess = 'ok' | 'denied'

/** A workspace the viewer has no membership in is denied, not empty. */
export function workspaceAccess(viewer: Viewer, workspaceId: string): WorkspaceAccess {
  return viewer.memberOf(workspaceId) ? 'ok' : 'denied'
}

/** Rows of one workspace whose source page the viewer can read. */
export function filterRows(
  rows: readonly IndexRow[],
  viewer: Viewer,
  workspaceId: string,
): IndexRow[] {
  if (workspaceAccess(viewer, workspaceId) === 'denied') return []
  return rows.filter((row) => row.workspaceId === workspaceId && viewer.canRead(row.pageId))
}

export interface BacklinkSummary {
  /** Backlinks the viewer can see. */
  visible: number
  /** True when more backlinks exist that the viewer cannot see. */
  hidden: boolean
  key: string
  params: { visible: number }
}

/**
 * Count the backlinks a viewer can see for one target. The hidden count is
 * never computed into the result, so the panel cannot leak how many pages exist.
 */
export function backlinkSummary(input: {
  rows: readonly IndexRow[]
  viewer: Viewer
  workspaceId: string
  targetPageId: string
}): BacklinkSummary {
  const inbound = input.rows.filter(
    (row) =>
      row.workspaceId === input.workspaceId &&
      row.targetKind === 'page' &&
      row.targetId === input.targetPageId,
  )
  const visibleSources = new Set<string>()
  let hidden = false
  for (const row of inbound) {
    if (input.viewer.canRead(row.pageId)) visibleSources.add(row.pageId)
    else hidden = true
  }
  return {
    visible: visibleSources.size,
    hidden,
    key: 'index.backlinks.visible',
    params: { visible: visibleSources.size },
  }
}

/** The panel line: "4 visible" plus a note when more exist, never a hidden count. */
export function backlinkLabel(summary: BacklinkSummary): {
  key: string
  params: { visible: number }
} {
  return {
    key: summary.hidden ? 'index.backlinks.visible-more' : 'index.backlinks.visible',
    params: { visible: summary.visible },
  }
}

export type ViewerResolution = 'resolved' | 'ambiguous' | 'unresolved'

/**
 * A target the viewer cannot read reads as unresolved for that viewer, even
 * though the page exists for someone else.
 */
export function resolveForViewer(input: {
  targetPageId: string | null
  ambiguous: boolean
  viewer: Viewer
}): ViewerResolution {
  if (input.ambiguous) return 'ambiguous'
  if (!input.targetPageId) return 'unresolved'
  return input.viewer.canRead(input.targetPageId) ? 'resolved' : 'unresolved'
}

/** Repair report wording when an unresolved target may exist somewhere else. */
export function repairNote(targetMayExistElsewhere: boolean): { key: string } {
  return {
    key: targetMayExistElsewhere ? 'index.repair.may-exist-elsewhere' : 'index.repair.missing',
  }
}

/** Counts are cached per viewer and per access version, so a permission change invalidates them. */
export interface CachedCount {
  pageId: string
  viewerId: string
  workspaceId: string
  aclVersion: number
  visible: number
}

export function countCacheKey(input: {
  workspaceId: string
  pageId: string
  viewerId: string
  aclVersion: number
}): string {
  return [input.workspaceId, input.pageId, input.viewerId, input.aclVersion].join('|')
}

/** A cached count is valid only for the access version it was computed under. */
export function countCacheValid(entry: CachedCount, aclVersion: number): boolean {
  return entry.aclVersion === aclVersion
}

/** Bumping this version on a permission change invalidates every cached count. */
export function bumpAclVersion(version: number): number {
  return version + 1
}
