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
