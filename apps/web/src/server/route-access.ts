/**
 * The `access` declaration a route module exports, and the checks the census cannot make.
 *
 * Every handler module under `apps/web/src/server/handlers/**` declares what it requires in a
 * module-level `access` object (#6667). `scripts/check-access-declarations.mjs` derives that object
 * from the gate calls in the file and fails when the two drift, in both directions, so a declaration
 * cannot describe a gate the code does not have (#2817).
 *
 * What that check compares is the declaration to the CODE. What it cannot see is the catalog: a
 * declaration naming `row.writ` is not a gate call, so there is nothing to compare it with, and it
 * passed as though it were real. `routeAccessProblems` is the missing half - every id the
 * declaration names must be a capability the catalog knows, and its scope must be one of the four
 * the app uses. The hub registry carries each module's declaration so this can be asked of the
 * routes the app actually serves.
 *
 * Deliberately not here: reading the declaration at request time to refuse a request. The shape has
 * no per-method answer - a module that reads with `content.read` and writes with `content.edit` says
 * so in one list - so a dispatcher enforcing that list would refuse the read half of every such
 * route. The gate is the gate call; this file keeps the declaration honest about it.
 *
 * ## The key policy the declaration decides (#4995)
 *
 * A route that asks a capability is reachable by an API key holding that capability. A route that
 * asks none refuses every key. Both halves are enforced already, and neither reads this file at
 * request time:
 *
 *   - `requirePrincipal(req, { capability })` asks the key's own capabilities, translated from its
 *     scopes through `SCOPE_CAPABILITIES` (`packages/core/src/publicapi/scopes.ts`), and marks the
 *     principal as bounded (`apps/web/src/lib/auth.ts:181`). A capability the route asks of its own
 *     seat is held to the same rule by `requireKeyHolds` (`:207`).
 *   - A handler that comes back with nothing marked is refused by `withRoute`
 *     (`apps/web/src/lib/api.ts:400-408`, 403 `key_route_ungated`). That is the conservative default:
 *     a route nobody argued a capability for is a route no standing credential reaches, and a
 *     membership or seat check is not a capability, so a seat-only read is closed to keys and open
 *     to a session, whose reach IS the seat.
 *
 * Because the census keeps the declaration and the gate naming the same thing, the declaration is
 * the single statement of which of the two a route is. Two consequences follow, and they are why
 * this policy adds no scope. A route that names no capability needs none added to be bounded - it is
 * already closed to keys. A route whose capability no scope carries is one no key can hold, which is
 * a deliberate absence in `SCOPE_CAPABILITIES` rather than a gap to fill; a scope that carried it
 * would be a new grant of authority, taken on its own, not a cleanup of this one.
 */
import { isCapabilityId, type CapabilityId } from '@learning-hub/core/workspace/capabilities'

/** The four things a route can require, in the vocabulary the modules already use. */
export const ROUTE_ACCESS_SCOPES = ['public', 'actor', 'workspace-member', 'possession'] as const
export type RouteAccessScope = (typeof ROUTE_ACCESS_SCOPES)[number]

/** The `access` object a handler module exports. */
export interface RouteAccess {
  readonly public: boolean
  readonly scope: RouteAccessScope
  /** The capability this module asks for somewhere in its own code. */
  readonly capability?: CapabilityId
  /** The capabilities it asks for, when its methods ask for different ones. */
  readonly capabilities?: readonly CapabilityId[]
}

const DECLARATION_KEYS = ['public', 'scope', 'capability', 'capabilities']

/**
 * Everything wrong with one module's declaration, as sentences a failing test can print.
 *
 * `path` is the route the module answers, so a message names the thing to open. An empty list is a
 * declaration the rest of the app can act on.
 */
export function routeAccessProblems(path: string, access: unknown): string[] {
  const problems: string[] = []
  if (access === null || typeof access !== 'object') {
    problems.push(`${path}: no access declaration (export a const access = {...} as const)`)
    return problems
  }
  const decl = access as Record<string, unknown>

  if (typeof decl.public !== 'boolean')
    problems.push(`${path}: access.public must be a boolean, got ${typeof decl.public}`)

  if (!(ROUTE_ACCESS_SCOPES as readonly unknown[]).includes(decl.scope)) {
    problems.push(
      `${path}: access.scope must be one of ${ROUTE_ACCESS_SCOPES.join(', ')}, ` +
        `got ${String(decl.scope)}`,
    )
  }

  if (decl.capability !== undefined) {
    const id = decl.capability
    if (typeof id !== 'string' || !isCapabilityId(id))
      problems.push(`${path}: access.capability ${String(id)} is not in the catalog`)
  }

  if (decl.capabilities !== undefined) {
    if (!Array.isArray(decl.capabilities) || decl.capabilities.length === 0) {
      problems.push(`${path}: access.capabilities must be a non-empty array`)
    } else {
      for (const id of decl.capabilities) {
        if (typeof id !== 'string' || !isCapabilityId(id))
          problems.push(`${path}: access.capabilities names ${String(id)}, which is not in the catalog`)
      }
    }
  }

  for (const key of Object.keys(decl)) {
    if (!DECLARATION_KEYS.includes(key))
      problems.push(`${path}: access.${key} is not a key this declaration reads`)
  }

  return problems
}
