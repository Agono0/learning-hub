/**
 * Project bookmarks (S3-74) — device-local links/files/commands per project.
 *
 * SP's project notes carry a bookmark row set; the 031/032 schema has no
 * project-attachment table, so the rows persist DEVICE-LOCAL (the same
 * pattern as board views and calendar feed caches — JSON in localStorage,
 * schema-validated, corrupted store reads as empty, never a crash). Restore
 * across devices would need a LEAD migration (`project_bookmarks`); the
 * shape here maps 1:1 onto such a table's columns.
 */
import {
  PROJECT_BOOKMARKS_STORAGE_KEY,
  parseProjectBookmarks,
  projectBookmarkSchema,
  type ProjectBookmark,
} from '@learning-hub/core/platform-project-bookmarks/index'

// The row shape and the tolerant read are held once, in core (spec 25), and re-exported here.
export { projectBookmarkSchema }
export type { ProjectBookmark }

/**
 * The schemes a bookmark may open. Only the web: a stored value that is not one of these is shown
 * as text, never as a link, so a `javascript:` or `data:` entry cannot run in the page it sits on.
 */
const SAFE_BOOKMARK_SCHEMES = new Set(['http:', 'https:'])

/** Shown beside a URL bookmark that is not a web link. */
export const NOT_A_WEB_LINK_TEXT = 'Not a web link'

/**
 * Whether a stored bookmark value is a web link the page may put in an `href`.
 *
 * The check parses the value instead of matching a prefix: browsers strip tabs and newlines
 * inside a scheme, so `java\tscript:alert(1)` would pass a naive `startsWith` test and still run.
 * Anything that is not `http:` or `https:` after parsing, and anything carrying control characters
 * or inner whitespace, is refused.
 */
export function isSafeBookmarkUrl(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed.length === 0) return false
  if (/[\u0000-\u001f\u007f\s]/.test(trimmed)) return false
  try {
    return SAFE_BOOKMARK_SCHEMES.has(new URL(trimmed).protocol)
  } catch {
    return false
  }
}

/**
 * The href a bookmark may use, or null when it must be shown as plain text. A `file` or `command`
 * bookmark never has an href: the web app does not open local paths and never runs commands.
 */
export function bookmarkHref(bookmark: Pick<ProjectBookmark, 'type' | 'value'>): string | null {
  if (bookmark.type !== 'url') return null
  return isSafeBookmarkUrl(bookmark.value) ? bookmark.value.trim() : null
}

/** Read the whole store. Corrupted JSON / wrong shape reads as empty. */
function loadAll(): Record<string, ProjectBookmark[]> {
  try {
    return parseProjectBookmarks(window.localStorage.getItem(PROJECT_BOOKMARKS_STORAGE_KEY))
  } catch {
    return {}
  }
}

function saveAll(all: Record<string, ProjectBookmark[]>): void {
  try {
    window.localStorage.setItem(PROJECT_BOOKMARKS_STORAGE_KEY, JSON.stringify(all))
  } catch {
    /* private mode — session-only bookmarks */
  }
}

/** Bookmarks of one project, oldest first. */
export function loadBookmarks(projectId: number): ProjectBookmark[] {
  return loadAll()[String(projectId)] ?? []
}

/** Add a bookmark (generates the id, stamps createdAt) and return the row. */
export function addBookmark(input: {
  projectId: number
  type: ProjectBookmark['type']
  value: string
  title?: string | null
}): ProjectBookmark {
  const bookmark: ProjectBookmark = {
    id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    projectId: input.projectId,
    type: input.type,
    value: input.value,
    title: input.title ?? null,
    createdAt: new Date().toISOString(),
  }
  const all = loadAll()
  const key = String(input.projectId)
  all[key] = [...(all[key] ?? []), bookmark]
  saveAll(all)
  return bookmark
}

/** Remove one bookmark; returns the remaining rows for the project. */
export function removeBookmark(projectId: number, bookmarkId: string): ProjectBookmark[] {
  const all = loadAll()
  const key = String(projectId)
  const remaining = (all[key] ?? []).filter((b) => b.id !== bookmarkId)
  all[key] = remaining
  saveAll(all)
  return remaining
}
