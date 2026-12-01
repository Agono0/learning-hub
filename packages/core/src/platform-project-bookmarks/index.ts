/**
 * @file index.ts
 * @description Project bookmark row shape and store rules (spec 25, PLAT-972).
 *
 * Pure, no I/O. One row per bookmark with a stable id generated at add time (rules 1, 4), stored
 * device-local and zod-validated on every read so corruption reads as empty (rule 2), one key for
 * every project with per-project reads filtering rather than keying (rule 5). The shape maps 1:1
 * onto a future synced table, which does not exist yet (rule 3).
 */
import { z } from 'zod'

/** The row shape; the columns a future `project_bookmarks` table would carry (rule 3). */
export const projectBookmarkSchema = z.object({
  id: z.string().min(1).max(64),
  projectId: z.number().int().positive(),
  type: z.enum(['file', 'url', 'command']),
  value: z.string().min(1).max(2000),
  title: z.string().max(200).nullable(),
  createdAt: z.string().min(1),
})
export type ProjectBookmark = z.infer<typeof projectBookmarkSchema>

/** One key for every project's rows; per-project reads filter (rule 5). */
export const PROJECT_BOOKMARKS_STORAGE_KEY = 'lh-project-bookmarks'

/** Bookmarks do not sync until a migration assigns the table (rule 3). */
export function bookmarksSync(): false {
  return false
}

/** A read that finds corrupt JSON or a wrong shape yields no rows (rule 2). */
export function parseProjectBookmarks(raw: string | null): Record<string, ProjectBookmark[]> {
  if (raw === null) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {}
  }
  if (typeof parsed !== 'object' || parsed === null) return {}
  const out: Record<string, ProjectBookmark[]> = {}
  for (const [projectId, rows] of Object.entries(parsed as Record<string, unknown>)) {
    if (!Array.isArray(rows)) continue
    out[projectId] = rows
      .map((row) => projectBookmarkSchema.safeParse(row))
      .filter((result): result is { success: true; data: ProjectBookmark } => result.success)
      .map((result) => result.data)
  }
  return out
}

/** Rows of one project, oldest first (rule 5). */
export function bookmarksForProject(
  store: Record<string, ProjectBookmark[]>,
  projectId: number,
): ProjectBookmark[] {
  return [...(store[String(projectId)] ?? [])].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )
}

/** Two identical commands on one project are two rows: the id is generated, not derived (rule 4). */
export function addBookmark(
  store: Record<string, ProjectBookmark[]>,
  row: ProjectBookmark,
): Record<string, ProjectBookmark[]> {
  const key = String(row.projectId)
  return { ...store, [key]: [...(store[key] ?? []), row] }
}

/** The title the UI shows when the user gave none (rule 1). */
export function bookmarkTitle(row: ProjectBookmark): string {
  return row.title ?? row.value
}
