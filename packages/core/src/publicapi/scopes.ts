/**
 * API key scopes (PAPI-003; spec 14.7).
 *
 * Scopes are `resource:action` strings from a fixed list. The same list feeds the create
 * sheet and `GET /api/keys/scopes`, so the two cannot drift. Admin-only powers (members,
 * keys, export) are deliberately absent: a key cannot be given the ability to mint more
 * authority in the first release.
 */

export interface ScopeInfo {
  scope: string
  resource: string
  action: 'read' | 'write'
  /** Catalog key for the plain-word description (translated by the UI). */
  descriptionKey: string
  description: string
}

const mk = (resource: string, action: 'read' | 'write', description: string): ScopeInfo => ({
  scope: `${resource}:${action}`,
  resource,
  action,
  descriptionKey: `api.scope.${resource}.${action}`,
  description,
})

export const SCOPE_CATALOG: readonly ScopeInfo[] = [
  mk('page', 'read', 'Read pages and their content'),
  mk('page', 'write', 'Create and edit pages'),
  mk('row', 'read', 'Read database rows'),
  mk('row', 'write', 'Create and edit database rows'),
  mk('deck', 'read', 'Read decks and cards'),
  mk('deck', 'write', 'Create and edit decks and cards'),
  mk('event', 'read', 'Read the event stream'),
  mk('form', 'read', 'Read forms and their responses'),
  mk('form', 'write', 'Create and edit forms'),
]

/** Scopes that no key may hold, named so a refusal can explain itself. */
export const ADMIN_ONLY_RESOURCES = ['member', 'key', 'export', 'billing', 'role'] as const

export function allScopes(): string[] {
  return SCOPE_CATALOG.map((s) => s.scope)
}

export class ScopeError extends Error {
  constructor(
    public readonly code: 'scope_unknown' | 'scope_admin_only' | 'scope_missing' | 'scope_role',
    message: string,
    public readonly scope?: string,
  ) {
    super(message)
    this.name = 'ScopeError'
  }
}

/** Validate a requested set for a new or widened key. Returns the set deduped, sorted. */
export function validateScopes(requested: readonly string[]): string[] {
  if (requested.length === 0)
    throw new ScopeError('scope_missing', 'A key needs at least one scope')
  const known = new Set(allScopes())
  const out = new Set<string>()
  for (const s of requested) {
    const resource = s.split(':')[0] ?? ''
    if ((ADMIN_ONLY_RESOURCES as readonly string[]).includes(resource))
      throw new ScopeError('scope_admin_only', `${s} is not available to API keys`, s)
    if (!known.has(s)) throw new ScopeError('scope_unknown', `Unknown scope: ${s}`, s)
    out.add(s)
  }
  return [...out].sort()
}

/** A write scope implies the matching read scope for the same resource (rule 3). */
export function expandScopes(scopes: readonly string[]): Set<string> {
  const out = new Set(scopes)
  for (const s of scopes) {
    const [resource, action] = s.split(':')
    if (action === 'write' && allScopes().includes(`${resource}:read`)) out.add(`${resource}:read`)
  }
  return out
}

/**
 * Authorise one request needing `required` scopes (rules 2, 4). `roleAllows` is the
 * principal's own permission check, so the effective permission is the intersection of key
 * and role. Refuses with the FIRST missing scope named.
 */
export function authorizeScopes(
  keyScopes: readonly string[],
  required: readonly string[],
  roleAllows: (scope: string) => boolean,
): void {
  const have = expandScopes(keyScopes)
  for (const r of required) {
    if (!have.has(r)) throw new ScopeError('scope_missing', `This key lacks the ${r} scope`, r)
    if (!roleAllows(r))
      throw new ScopeError('scope_role', `The key owner's role does not allow ${r}`, r)
  }
}

/** Narrowing is allowed with the key itself; widening needs a session (rule 6). */
export function isWidening(before: readonly string[], after: readonly string[]): boolean {
  const b = expandScopes(before)
  return after.some((s) => !b.has(s))
}
