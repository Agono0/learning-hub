/**
 * The SQL side of {@link isInstallScope} (#8304).
 *
 * The install's own content is stored under two spellings while the backfill is pending: `null`
 * where the writer takes `writeScope`'s answer, and `'local'` in the reading and exam families. A
 * filter that matches one spelling misses every row written in the other, and the miss is invisible:
 * the row exists, the query is right, and the list comes back short.
 *
 * So a filter asks this instead of `eq(column, scope)`. A tenant scope compiles to exactly the
 * comparison it did before; the install's own scope matches both spellings.
 */
import { eq, isNull, or, type SQL } from 'drizzle-orm'
import { isInstallScope, LOCAL_WORKSPACE_ID } from './plans-usage'

/**
 * Always a fragment, never `undefined`: callers build `const filters: SQL[]` from it, and `or()`'s
 * type admits `undefined` only because it accepts a variadic list (#8304). The `??` is the type's
 * shape being satisfied rather than a case that happens - `or()` with two operands always returns
 * a fragment - and returning the null check alone keeps the fallback one of the two the caller
 * already meant.
 */
export function installScopeMatches(
  column: Parameters<typeof isNull>[0],
  scope: string | null | undefined,
): SQL {
  if (isInstallScope(scope)) {
    return or(isNull(column), eq(column, LOCAL_WORKSPACE_ID)) ?? isNull(column)
  }
  return eq(column, scope)
}

/**
 * The JS side of {@link installScopeMatches}: a row's workspace value against the scope a request
 * acts in, for the comparisons that happen in TypeScript rather than in SQL.
 *
 * The two must agree, or a row filtered out of a query is still visible to a comparison made after
 * it. The install's own scope matches both spellings; a tenant scope matches only itself, and a row
 * with no workspace at all is the install's.
 */
export function installScopeValueMatches(
  rowWorkspace: string | null | undefined,
  scope: string | null | undefined,
): boolean {
  if (isInstallScope(scope)) return isInstallScope(rowWorkspace)
  return rowWorkspace === scope
}
