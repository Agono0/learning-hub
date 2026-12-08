/**
 * The workspace a curriculum read belongs to (#7074).
 *
 * The scope itself is the content family's (MIG-002, #2421): `ContentScope` and
 * `requireContentScope` from `./content-scope`, because a scope is a scope whichever family is being
 * read and a second copy of the type would be a second thing to keep in step. What the family needs
 * of its own is the predicate, which names the column it is filtering.
 */
import { eq, isNull } from 'drizzle-orm'
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core'

/**
 * The rows of one curriculum table that belong to a scope.
 *
 * A null workspace is the install's own curriculum: a single-device install holds no workspace row and
 * its rows carry null, so null matches null rather than matching nothing - `eq(column, null)` compiles
 * and never matches, which is the quiet way to lose every row.
 */
export function inCurriculumWorkspace(column: SQLiteColumn, workspaceId: string | null) {
  return workspaceId === null ? isNull(column) : eq(column, workspaceId)
}
