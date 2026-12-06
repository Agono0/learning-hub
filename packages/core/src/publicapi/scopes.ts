/**
 * API key scopes (PAPI-003; spec 14.7).
 *
 * Scopes are `resource:action` strings from a fixed list. The same list feeds the create
 * sheet and `GET /api/keys/scopes`, so the two cannot drift. Admin-only powers (members,
 * keys, export, roles) are deliberately absent: a key cannot be given the ability to mint
 * more authority in the first release. `billing:write` is absent for a different reason:
 * a money mark is a step-up action (see `billing/step-up`), so a standing credential may
 * read billing and never move money.
 *
 * A scope is not the thing a route checks. Routes ask `hasCapability(principal, id)` for a
 * workspace capability (`@learning-hub/core/workspace/capabilities`), and a key's
 * capabilities come from {@link capabilitiesForScopes}: the scope set a person granted,
 * translated through {@link SCOPE_CAPABILITIES}. Before that table existed a key's
 * capabilities were its scope strings, so `page:read` answered "no" to every capability a
 * route named and the scope set bounded nothing at all.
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
  mk('automation', 'read', 'Read automations, their runs and their drops'),
  mk('automation', 'write', 'Create, edit, run and pause automations'),
  mk('billing', 'read', 'Read invoices, billing records and plan usage'),
  mk('usage', 'read', 'Read plan usage and limits'),
  mk('exam', 'read', 'Read exam profiles, sittings and results'),
  mk('exam', 'write', 'Start, answer and submit exam sittings'),
]

/**
 * Resources no key may hold at all, named so a refusal can explain itself. A key that could
 * hold one of these would be able to widen its own authority.
 */
export const ADMIN_ONLY_RESOURCES = ['member', 'key', 'export', 'role'] as const

/**
 * Individual scopes no key may hold even though their resource is otherwise available.
 * `billing:write` moves money, and a money mark is a step-up action taken by a person.
 */
export const ADMIN_ONLY_SCOPES = ['billing:write'] as const

/**
 * The one table from a scope to the workspace capabilities it stands for.
 *
 * This is what makes a scope mean something: `page:write` is not a string a route compares,
 * it is `content.create` and `content.edit`, which is what the page routes ask for. Every
 * capability named here exists in `@learning-hub/core/workspace/capabilities` (rule: the
 * catalog is the one source), and the table test in
 * `packages/core/tests/publicapi-scopes.test.ts` enumerates that in both directions.
 *
 * FOUR CAPABILITIES NO SCOPE HERE GRANTS, ON PURPOSE. `study.state`, `exam.sit`, `content.delete`
 * and `audit.read` are asked by routes across the personal-learning core and the admin surface, and
 * nothing in this table stands for any of them, so a key cannot hold one however it was minted:
 * `study.state` because a grade, an undo or a schedule change is a learner's own state and a
 * standing credential must not move it while nobody is present; `exam.sit` because an attempt is
 * recorded against a person and a pass issues a certificate; `content.delete` because a delete is
 * the one content write nobody can review afterwards; `audit.read` because the log is the record of
 * what every credential did, so what reads it is a person's session. Adding a scope for one of these
 * is a product decision, not a cleanup: it widens every key minted with it, and the route gates are
 * written expecting the refusal.
 */
export const SCOPE_CAPABILITIES: Readonly<Record<string, readonly string[]>> = {
  // A capture rule reads and rewrites the owner's own captured items, which is content: the rule's
  // effect lands on tags and filing, not on an automation definition. `capture.organize` arranges
  // the same items - reversible arrangement that destroys nothing, commits no money and grants
  // nothing - so it rides the write scope the way `page:write` does.
  'page:read': ['content.read', 'capture.read'],
  'page:write': ['content.create', 'content.edit', 'capture.organize'],
  'row:read': ['content.read'],
  'row:write': ['content.create', 'content.edit'],
  'deck:read': ['content.read'],
  'deck:write': ['content.create', 'content.edit'],
  'event:read': ['content.read'],
  'form:read': ['content.read'],
  'form:write': ['content.create', 'content.edit'],
  'automation:read': ['automation.read'],
  'automation:write': ['automation.write'],
  'billing:read': ['billing.view'],
  'usage:read': ['billing.view'],
  'exam:read': ['exam.read'],
  'exam:write': ['exam.sit'],
}

export function allScopes(): string[] {
  return SCOPE_CATALOG.map((s) => s.scope)
}

export class ScopeError extends Error {
  constructor(
    public readonly code:
      'scope_unknown' | 'scope_admin_only' | 'scope_missing' | 'scope_role' | 'scope_ungated',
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
    if ((ADMIN_ONLY_SCOPES as readonly string[]).includes(s))
      throw new ScopeError(
        'scope_admin_only',
        `${s} is a step-up action and is not available to API keys`,
        s,
      )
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
 * The workspace capabilities a key with these scopes holds.
 *
 * Built from the EXPANDED set, so `page:write` also carries `content.read`, and deduped and
 * sorted so a principal's capability list is stable and comparable. This is the function
 * `resolvePrincipal` uses to build a key's capabilities, which is what makes
 * `hasCapability` answer the same question for a key as for a session.
 */
export function capabilitiesForScopes(scopes: readonly string[]): string[] {
  const out = new Set<string>()
  for (const scope of expandScopes(scopes)) {
    for (const capability of SCOPE_CAPABILITIES[scope] ?? []) out.add(capability)
  }
  return [...out].sort()
}

/** The scopes that would grant a capability, for a refusal that says what to mint instead. */
export function scopesGranting(capability: string): string[] {
  return Object.keys(SCOPE_CAPABILITIES)
    .filter((scope) => (SCOPE_CAPABILITIES[scope] ?? []).includes(capability))
    .sort()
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
