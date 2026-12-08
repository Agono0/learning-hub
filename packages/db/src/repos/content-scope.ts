/**
 * The scope every content write takes (MIG-002, #2421).
 *
 * Required in the types, and checked here at runtime, because this box cannot run a typecheck: a
 * caller that passes nothing, or passes the wrong object, throws on its first call with an error
 * naming the function, instead of writing a row that silently belongs to nobody.
 *
 * `null` is a real answer, not a missing one: it means the install's own content, which is what a
 * single-device install has because it holds no workspace row at all.
 */
import { eq, isNull, or } from 'drizzle-orm'
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core'

/**
 * The rows of one content table a read may see (#7089): the install's own, which carries a null
 * workspace and belongs to every workspace on the install (the rule #6433 settled for the course
 * slug), plus the caller's own workspace.
 *
 * This is the read half of the scope. `requireContentScope` settles which workspace a write belongs
 * to; a read also has to admit the install's own rows, which is why it is a second function and not
 * a second meaning.
 */
export function inReadScope(column: SQLiteColumn, workspaceId: string | null) {
  return workspaceId === null ? isNull(column) : or(isNull(column), eq(column, workspaceId))
}

export interface ContentScope {
  readonly workspaceId: string | null
}

export function requireContentScope(scope: ContentScope | undefined, fn: string): string | null {
  if (
    scope === undefined ||
    scope === null ||
    typeof scope !== 'object' ||
    !('workspaceId' in scope)
  )
    throw new Error(
      `${fn}: a write needs a scope and the caller passed none (MIG-002, #2421). Pass { workspaceId } - null means the install's own content.`,
    )
  const id = (scope as { workspaceId?: unknown }).workspaceId
  if (id !== null && typeof id !== 'string')
    throw new Error(
      `${fn}: scope.workspaceId must be a string or null, and the caller passed ${typeof id} (MIG-002, #2421).`,
    )
  return id
}

/**
 * The scope a host writes the install's own content with (#7089).
 *
 * `null` is a workspace here, not a missing one: a single-device install holds no workspace row, so
 * its goals, ideas and palaces belong to the install itself. Naming it at the call site is what makes
 * a grep for this constant the complete list of hosts that write install-wide on purpose, instead of
 * a bare literal that reads like a forgotten argument.
 */
export const INSTALL_CONTENT_SCOPE: ContentScope = { workspaceId: null }
