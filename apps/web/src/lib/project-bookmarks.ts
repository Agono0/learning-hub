/**
 * Project bookmarks (S3-74) — device-local links/files/commands per project.
 *
 * SP's project notes carry a bookmark row set; the 031/032 schema has no
 * project-attachment table, so the rows persist DEVICE-LOCAL (the same
 * pattern as board views and calendar feed caches — JSON in localStorage,
 * narrowed on read, corrupted store reads as empty, never a crash). Restore
 * across devices would need a LEAD migration (`project_bookmarks`); the
 * shape here maps 1:1 onto such a table's columns.
 *
 * No schema library on purpose (BUNDLE-5, board #2065): /tasks/projects/detail
 * reaches this module before anything is clicked, so a schema imported here
 * would ride that route's first load for a six-field row.
 */

/** A bookmark's kind: a link, a file path or a command line. */
export type BookmarkType = 'file' | 'url' | 'command'

/** One bookmark row (SP: links, files and shell commands on a project). */
export interface ProjectBookmark {
  /** Stable local id (generated at add time). */
  id: string
  projectId: number
  type: BookmarkType
  /** The link href, file path or command line. */
  value: string
  /** Optional display title (defaults to the value in the UI). */
  title: string | null
  createdAt: string
}

const KEY = 'lh-project-bookmarks'
const TYPES: readonly BookmarkType[] = ['file', 'url', 'command']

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

// ── Narrowing (what a stored row has to be, checked by hand) ────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A string of 1..max characters, or null. */
function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  return value.length >= 1 && value.length <= max ? value : null
}

/**
 * A stored row, or null. Rows that are not a bookmark are dropped one by one,
 * so one corrupted entry cannot empty a project's whole list.
 *
 * Exported so a test can drive the narrowing directly; the store functions
 * below are the only production callers.
 */
export function narrowBookmark(value: unknown): ProjectBookmark | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 64)
  const bookmarkValue = text(value.value, 2000)
  const createdAt = text(value.createdAt, 64)
  const projectId = value.projectId
  const type = TYPES.find((candidate) => candidate === value.type) ?? null
  if (
    id === null ||
    bookmarkValue === null ||
    createdAt === null ||
    type === null ||
    typeof projectId !== 'number' ||
    !Number.isInteger(projectId) ||
    projectId <= 0
  ) {
    return null
  }
  let title: string | null = null
  if (value.title !== undefined && value.title !== null) {
    if (typeof value.title !== 'string' || value.title.length > 200) return null
    title = value.title
  }
  return { id, projectId, type, value: bookmarkValue, title, createdAt }
}

// ── Store ───────────────────────────────────────────────────────────────────

/** Read the whole store. Corrupted JSON / wrong shape reads as empty. */
function loadAll(): Record<string, ProjectBookmark[]> {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw === null) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    const out: Record<string, ProjectBookmark[]> = {}
    for (const [projectId, rows] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(rows)) continue
      const valid: ProjectBookmark[] = []
      for (const row of rows) {
        const bookmark = narrowBookmark(row)
        if (bookmark !== null) valid.push(bookmark)
      }
      out[projectId] = valid
    }
    return out
  } catch {
    return {}
  }
}

function saveAll(all: Record<string, ProjectBookmark[]>): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all))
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
  const remaining = (all[key] ?? []).filter((bookmark) => bookmark.id !== bookmarkId)
  all[key] = remaining
  saveAll(all)
  return remaining
}
