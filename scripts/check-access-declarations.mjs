#!/usr/bin/env node
/**
 * Every route handler that declares `access` also enforces something inline, and nothing in the repo
 * compares the two. So a declaration can drift from the behaviour beside it and no gate notices:
 * the handler keeps refusing correctly, the declaration keeps saying something else, and the next
 * reader believes the declaration (#2817).
 *
 * This checks the pair. For each handler exporting `access`:
 *
 *   - `capability: '<id>'` must appear in a gate call in the file, or in the handler the file
 *     re-exports (a shim such as `courses/[id]/route.ts`, which exports DELETE from the curriculum
 *     route and declares the capability its target enforces);
 *   - `public: false` must be accompanied by at least one gate call in the file or its target.
 *
 * "In the file" includes a server helper the file imports and calls, one level: a route whose gate is
 * `classroomStaff` reads its capability inside `apps/web/src/server/classroom.ts` (the roster helper's
 * first line is `courseActor(req, 'content.read')`), and the route that calls it names nothing itself.
 * Reading only the file reported that route as drift when it was correctly gated (#7017).
 *
 * One hop, and only one: a helper that delegates again to another helper is not followed, and a
 * declaration whose capability lives two hops away is still reported, with the same sentence. That is
 * a report, not a guess: nothing here decides that a route is correctly gated when it cannot see it.
 *
 * It does not decide whether the gate is the RIGHT one - that needs a read. It decides whether the
 * declaration and the gate name the same thing, which is the part a machine can settle and the part
 * that drifts silently.
 *
 * A failure names the pair, not a count: "courses/x declares capability courses.staff but no gate
 * call in the file names it" is a sentence someone can act on.
 *
 * ## Coverage (#6667)
 *
 * The pair check only saw handlers that already declared. A handler that declared nothing was
 * invisible, which is how 1,070 of 1,094 came to say nothing about who may call them. Every handler
 * now declares, and a handler without a declaration is the failure: the message carries the
 * declaration to add, derived from the gate call already in the file, so the fix is a paste rather
 * than a decision.
 *
 * ## What a declaration says, and how this derives it
 *
 *   public   false when the file (or its re-export target, or a helper one hop down) calls a gate
 *            that resolves a caller; true only for a handler this check cannot see gating, which
 *            then needs a reason in scripts/access-exemptions.json.
 *   scope    what the gate call PROVES, not what the handler later reads. Four values:
 *              workspace-member  a gate proves membership of, or a seat in, a named workspace
 *                                (requireWorkspaceMember, requireSeat, pageScope, databaseAction,
 *                                requirePageAccess, assertMemberClaim, formInScopeWithActor, ...)
 *              possession        the credential is a token or hash in the address
 *                                (readShareLink, getSubmissionByToken, claimOneTimeReadById, ...)
 *              actor             a gate proves a verified caller and nothing more
 *                                (requirePrincipal, courseActor, examRequest, callerRefusal, ...)
 *              public            no gate at all; the route answers before anyone has a session
 *            A handler whose data lives in a workspace but whose gate resolves only the caller says
 *            `actor`, and that gap is the thing a reader should see rather than have smoothed over.
 *   capability / capabilities
 *            the capability ids the gate calls name, read from the quoted literals in their
 *            arguments. One id is `capability: '<id>'`; several are `capabilities: ['a', 'b']`. The
 *            check runs both ways: an id the gate names and the declaration omits is drift too.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The helpers this repo actually gates through, not only the ones that spell `requirePrincipal` in
 * the handler's own file (#6667). Each family below resolves the caller and refuses without one:
 *
 *   `examRequest`                        -> requirePrincipal (exam-profiles/_shared.ts)
 *   `pageScope` / `pageAction`           -> requirePrincipal, then the seat and page checks
 *   `databaseAction` / `databaseScope`   -> requirePrincipal, then requireWorkspaceMember
 *   `bindCaller` / `withSessionAlias` / `callerAlias` / `callerOf` -> requirePrincipal, then the
 *                                        owner handle, refusing with 403
 *   `courseActor`                        -> requirePrincipal
 *   `callerRefusal`                      -> 401, then the staff capability
 *
 * A guard that takes the capability as an ARGUMENT is not in that pattern's reach by name:
 * `sourceFor(principal, id, 'content.edit')` and `resolveBillingWorkspace(principal, id)` refuse on
 * a capability the call names in its arguments, and this check read those files as though they
 * asked for nothing, so their declarations could disagree with their code and stay green. They are
 * read by `ARGUMENT_GUARDS` below, which only adds capabilities: the caller and scope rules, and
 * the one-hop helper rule, are unchanged.
 *
 * The token families are a different kind of gate: the token in the path, the body or the query is
 * the credential, and a dead or unpublished one answers the same 404 as a missing record. Only the
 * helpers that RESOLVE or VALIDATE a token are here: a parser such as `publicIdParam` reads an id
 * and refuses nothing, so counting it as a gate would be the false pass this list is for. A
 * resolver is that mistake in the other direction: `resolvePrincipal` returns `{ ok: false }`
 * instead of refusing, and a public route calls it to read a session when one happens to be sent,
 * so a file whose only match is a resolver has no gate at all and must not be declared as though it
 * had one (#7370 follow-up: two possession routes were declared `public: false` on that match).
 */
const GATE =
  /\b(require\w+|assert\w+|pageAccess\w*|\w*Actor|\w*Principal|examRequest|pageScope|pageAction|databaseScope|databaseAction|bindCaller|withSessionAlias|callerAlias|callerOf|callerRefusal|formInScope|formScopeFor|claimOneTimeReadById|readShareLink|resolveShareLink|readSharedPlan|getSubmissionByToken|isValidPublishToken|isValidFeedToken)\s*\(([^)]*)\)/g

/**
 * What each gate helper proves about scope. A name missing from this table proves `actor`: it
 * resolved a caller and this file does not say what the caller may reach. Adding a helper here is
 * how its routes start declaring the stronger scope, so the table is the one place to change.
 */
export const SCOPE_BY_HELPER = {
  'workspace-member': [
    'requireWorkspaceMember',
    'requireSeat',
    'requirePageSeat',
    'requireRaidSeat',
    'requireWorkspaceOwner',
    // `requireDeckInCallerScope` belongs in this list: it proves the deck is in the caller's
    // workspace, which is what this table records. It is not added yet because the check requires
    // the declaration and the proof to match exactly, and three routes that call it declare
    // `scope: 'actor'` - they refuse a member at the door today (`requirePrincipal` without
    // `allowMember`), so their declaration is true and the table entry is what waits for the
    // member-seat work (#8316).
    'requireCardInWorkspace',
    'requireEndpointWorkspace',
    'requireRuleWorkspace',
    'requireDeckRowInCallerWorkspace',
    'requirePageAccess',
    'pageAccessFor',
    'pageScope',
    'pageAction',
    'databaseScope',
    'databaseAction',
    'assertSiteWorkspace',
    'assertMemberClaim',
    'requireVaultHistoryScope',
    'memberIdForActor',
    'memberRowForActor',
    'formInScope',
    'formInScopeWithActor',
  ],
  possession: [
    'claimOneTimeReadById',
    'readShareLink',
    'resolveShareLink',
    'readSharedPlan',
    'getSubmissionByToken',
    'isValidPublishToken',
    'isValidFeedToken',
  ],
}

/**
 * Gates that refuse on policy rather than identity: they read a workspace and can answer 423 or 400,
 * but they resolve no caller, so a file whose only gate is one of these still says nothing about who
 * may call it.
 */
const NON_CALLER_GATES = new Set(['assertHostedWorkAllowed'])

/** Strongest first: a file that proves membership and possession is a member route. */
const SCOPE_ORDER = ['workspace-member', 'possession', 'actor']

/** Every value `scope` may take. */
export const SCOPES = [...SCOPE_ORDER, 'public']

/** A capability id in a gate call: `content.read`, `study.state`, `ai:invoke`. */
const CAPABILITY_LITERAL = /'([a-z][a-z0-9-]*(?:[.:][a-z][a-z0-9-]*)+)'/g

const PRINT_WIDTH = 100

/** The three files this check reads outside a handler: the catalog, the inventory and the app root. */
const HANDLERS = 'apps/web/src/server/handlers'
const APP_ROOT = 'apps/web/src'
const ROUTE_CAPABILITIES_FILE = 'packages/core/src/workspace/capabilities.ts'
const GUARD_FILE = 'packages/core/src/permissions/guard.ts'

export function declarationOf(src) {
  const m = /(?:export )?const access\s*=\s*\{([\s\S]*?)\}\s*(?:as const)?/.exec(src)
  if (!m) return null
  const body = m[1]
  const cap = /capability:\s*'([^']+)'/.exec(body)
  const caps = /capabilities:\s*\[([^\]]*)\]/.exec(body)
  const scope = /scope:\s*'([^']+)'/.exec(body)
  const pub = /public:\s*(true|false)/.exec(body)
  return {
    capability: cap ? cap[1] : null,
    capabilities: caps ? [...caps[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [],
    scope: scope ? scope[1] : null,
    public: pub ? pub[1] : null,
    body: body.replace(/\s+/g, ' ').trim(),
  }
}

/** The capability ids every one of these calls names in its arguments. */
export function capabilitiesOf(gates) {
  const out = new Set()
  for (const g of gates) for (const m of g.matchAll(CAPABILITY_LITERAL)) out.add(m[1])
  return [...out].sort()
}

/** The handler-relative route for a route file, or null when it is outside the handlers tree. */
export function routeOf(file) {
  const p = file.replace(/\\/g, '/')
  const i = p.indexOf(`${HANDLERS}/`)
  if (i < 0) return null
  return p.slice(i + HANDLERS.length + 1).replace(/\/route\.ts$/, '')
}

/** The registry that imports every handler module and carries its declaration onto the route. */
const REGISTRY = 'apps/web/src/hub/handlers-registry.ts'

let registrySource = null

/** The registry's source, read once: this is asked per handler, and the file is large. */
function registry() {
  if (registrySource === null) {
    try {
      registrySource = readFileSync(REGISTRY, 'utf8')
    } catch {
      registrySource = ''
    }
  }
  return registrySource
}

/**
 * Does the route-access registry consume this module's `access` export?
 *
 * It does, for every route the app serves: the registry imports the handler module as a namespace,
 * hands it to `add`, and `add` reads `mod.access` onto the route entry, which `matchRoute` and
 * `registeredRoutes` answer with (`apps/web/src/hub/handlers-registry.ts:826`). That is the
 * consumption an exported declaration exists for, and it is why the export is not an unused export
 * (#6667, #2817).
 *
 * What this can see is that pair, not the type checker: the namespace import for THIS module, and
 * either a `.access` read off that namespace or the namespace handed to `add`. An export in a module
 * the registry does not import - a handler outside the route table, or a file that is not a route -
 * is still a finding, which is the case the rule was written for.
 */
export function carriedByRegistry(file, registrySrc = registry()) {
  const route = routeOf(file)
  if (route === null) return false
  const spec = `../server/handlers/${route}/route`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const ns = new RegExp(`import \\* as (\\w+) from '${spec}'`).exec(registrySrc)
  if (!ns) return false
  const name = ns[1]
  return new RegExp(`(?:^|[^\\w.])${name}\\.access\\b|add\\([^)]*,\\s*${name}\\)`, 'm').test(
    registrySrc,
  )
}

/** `ROUTE_CAPABILITIES` name -> id, from the catalog that declares them. */
export function routeCapabilityTable() {
  try {
    const block = /export const ROUTE_CAPABILITIES[^=]*=\s*\{([\s\S]*?)\n\}/.exec(
      readFileSync(ROUTE_CAPABILITIES_FILE, 'utf8'),
    )
    if (!block) return {}
    return Object.fromEntries(
      [...block[1].matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]),
    )
  } catch {
    return {}
  }
}

/** A capability id from a const initialiser: a literal, or `ROUTE_CAPABILITIES.<name>`. */
function capabilityOfExpression(expr, table) {
  const literal = /^\s*'([^']+)'\s*$/.exec(expr)
  if (literal) return literal[1]
  const ref = /^\s*ROUTE_CAPABILITIES\.(\w+)\s*$/.exec(expr)
  return ref ? (table[ref[1]] ?? null) : null
}

/**
 * The capability constants a handler can pass: its own `const X_CAPABILITY = ...` and the ones it
 * imports by name. A gate that passes a constant asks for a capability exactly as one that passes a
 * literal does, and this check read only literals - so 44 handlers enforced a capability their
 * declaration did not name, and the check could not fail a handler that dropped the gate.
 */
export function capabilityConstants(file, table = routeCapabilityTable()) {
  const src = readFileSync(file, 'utf8')
  const out = {}
  for (const m of src.matchAll(
    /(?:export )?const ((?:[A-Z][A-Z0-9_]*)?CAPABILITY)\s*=\s*([^\n]+)/g,
  )) {
    const id = capabilityOfExpression(m[2], table)
    if (id) out[m[1]] = id
  }
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'((?:@\/|\.{1,2}\/)[^']+)'/g)) {
    const names = m[1]
      .split(',')
      .map((s) =>
        s
          .trim()
          .split(/\s+as\s+/)
          .pop(),
      )
      .filter((n) => n && /CAPABILITY$/.test(n))
    if (names.length === 0) continue
    const base = m[2].startsWith('@/')
      ? resolve(APP_ROOT, m[2].slice(2))
      : resolve(dirname(file), m[2])
    for (const name of names) {
      for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) {
        try {
          const decl = new RegExp(`export const ${name}\\s*=\\s*([^\\n]+)`).exec(
            readFileSync(candidate, 'utf8'),
          )
          const id = decl ? capabilityOfExpression(decl[1], table) : null
          if (id) {
            out[name] = id
            break
          }
        } catch {}
      }
    }
  }
  return out
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** The methods this handler exports, in the spellings the tree uses. */
export function methodsOf(src) {
  const out = new Set()
  for (const m of src.matchAll(
    /export\s+(?:const|async function|function)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g,
  ))
    out.add(m[1])
  return [...out]
}

/**
 * Gates that decide the capability themselves. `databaseScope` asks `databaseCapability(req.method)`,
 * so a handler that calls it needs `row.read` for a read and `row.write` for anything else. A call
 * that names a capability instead - `databaseScope(req, 'audit.read')` - is the route overriding
 * that rule, and the override wins.
 *
 * `databaseAction` used to be on this list and is not a gate. It is a `try/catch` around the handler
 * body that turns a `DatabaseError` into an `ApiError`
 * (`apps/web/src/server/handlers/databases/route.ts`), and it asks for nothing. With it here, every
 * read-only POST under `databases/` derived `row.write` from its method alone, so three routes
 * declared a capability their code never asks for: the declaration matched the invention rather than
 * the gate. It is off the list, and the capability comes from the `databaseScope` call that every one
 * of those files already makes - all 25 files calling `databaseAction` call it too.
 */
const HELPER_CAPABILITIES = { databaseScope: 'database' }

/**
 * Guards that ask for their capability as an argument, so the name in the call says nothing about
 * it and the pattern above cannot see them: `sourceFor(principal, id, 'content.edit')` refuses a
 * caller who does not hold `content.edit`, and this check read the file as though it refused
 * nothing. `at` is the zero-based argument that carries the id; `fallback` is what the helper asks
 * when the call omits it, because a defaulted parameter refuses exactly as a passed one does -
 * `resolveBillingWorkspace(principal, id)` is a `billing.view` route.
 *
 * These only ADD capabilities. They never decide `caller` or `scope`, and they are read from the
 * route's own text rather than followed into a helper one hop down: a route whose guard lives
 * inside a server helper is left as this check found it rather than newly charged for it.
 */
const ARGUMENT_GUARDS = {
  sourceFor: { at: 2, fallback: 'content.read' },
  resolveBillingWorkspace: { at: 2, fallback: 'billing.view' },
  readCourseJson: { at: 2 },
  // The capability is the last argument, after a `getDb()` the gate pattern's `[^)]*` stops at,
  // so a call to this one contributed nothing at all before.
  requireCapability: { at: 3 },
}

/** One call to a guard above, with its arguments, tolerating the single level of nesting they use. */
const ARGUMENT_GUARD_CALL = new RegExp(
  `\\b(${Object.keys(ARGUMENT_GUARDS).join('|')})\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)`,
  'g',
)

/**
 * `hasCapability` answers a question instead of refusing, so the same call computes a display flag
 * in one handler (`collab/presence` assigns `canEdit` from it) and a refusal in another
 * (`admin/audit` and the grader branch of `exam-attempts/disputes/[id]`). Only a call in a position
 * that decides the response counts - an `if` condition or a `return`, on the same line as the call
 * because a window that may cross a newline also reaches an unrelated `if` above an assignment -
 * because that is the shape of a refusal; a call assigned to a variable or used as a filter
 * predicate is how a route reports what it could do, and demanding a declaration for that would be
 * a false finding.
 */
const DECIDING_HAS_CAPABILITY = [
  /\bif\s*\(([^;\n]*?)\bhasCapability\s*\(((?:[^()]|\([^()]*\))*)\)/g,
  /\breturn\b([^;\n]*?)\bhasCapability\s*\(((?:[^()]|\([^()]*\))*)\)/g,
]

/** The capability a guard argument names: a quoted id, or a constant this file declares or imports. */
function capabilityFromArgument(argument, constants) {
  const literal = /^\s*'([^']+)'\s*$/.exec(argument)
  if (literal) return literal[1]
  const constant = /^\s*((?:[A-Z][A-Z0-9_]*)?CAPABILITY)\s*$/.exec(argument)
  return constant ? (constants[constant[1]] ?? null) : null
}

/**
 * Every capability the argument guards in this source ask for. `constants` are the capability
 * constants the file declares or imports, so a guard that passes `PRINT_CAPABILITY` is read the
 * same as one that passes the literal.
 */
export function argumentGuardCapabilities(src, constants) {
  const out = new Set()
  for (const m of src.matchAll(ARGUMENT_GUARD_CALL)) {
    const rule = ARGUMENT_GUARDS[m[1]]
    const args = m[2]
      .split(',')
      .map((a) => a.trim())
      .filter((a) => a !== '')
    if (args.length > rule.at) {
      const id = capabilityFromArgument(args[rule.at], constants)
      if (id) out.add(id)
    } else if (rule.fallback) out.add(rule.fallback)
  }
  for (const pattern of DECIDING_HAS_CAPABILITY)
    for (const m of src.matchAll(pattern)) {
      const id = capabilityFromArgument(m[2], constants)
      if (id) out.add(id)
    }
  return out
}

/** Every capability id these gates ask for: literals, constants and the helper rules together. */
export function capabilitiesFor(gates, file) {
  const out = new Set(capabilitiesOf(gates))
  const table = routeCapabilityTable()
  const constants = capabilityConstants(file, table)
  const src = readFileSync(file, 'utf8')
  const methods = methodsOf(src)
  for (const id of argumentGuardCapabilities(src, constants)) out.add(id)
  for (const gate of gates) {
    const name = gate.slice(0, gate.indexOf('('))
    const args = gate.slice(gate.indexOf('(') + 1, -1)
    for (const m of args.matchAll(/\bROUTE_CAPABILITIES\.(\w+)/g)) {
      const id = table[m[1]]
      if (id) out.add(id)
    }
    for (const m of args.matchAll(/\b((?:[A-Z][A-Z0-9_]*)?CAPABILITY)\b/g)) {
      const id = constants[m[1]]
      if (id) out.add(id)
    }
    if (HELPER_CAPABILITIES[name] === 'database' && capabilitiesOf([gate]).length === 0) {
      if (methods.some((m) => READ_METHODS.has(m))) out.add('row.read')
      if (methods.some((m) => !READ_METHODS.has(m))) out.add('row.write')
    }
  }
  return [...out].sort()
}

let PUBLIC_PATHS = null

/** Every path `PUBLIC_ROUTES` says may answer without a principal. */
export function publicPaths() {
  if (PUBLIC_PATHS) return PUBLIC_PATHS
  try {
    const block = /export const PUBLIC_ROUTES[^=]*=\s*\{([\s\S]*?)\n\}/.exec(
      readFileSync(GUARD_FILE, 'utf8'),
    )
    PUBLIC_PATHS = new Set(block ? [...block[1].matchAll(/^\s*'([^']+)':/gm)].map((m) => m[1]) : [])
  } catch {
    PUBLIC_PATHS = new Set()
  }
  return PUBLIC_PATHS
}

/** Whether the route a handler file serves is one the inventory says answers without a session. */
export function isPublicPath(route) {
  return route !== null && publicPaths().has(`api/${route}`)
}

/** The strongest scope these calls prove, or null when they prove none. */
export function scopeOf(gates) {
  const names = new Set(gates.map((g) => g.slice(0, g.indexOf('('))))
  for (const scope of SCOPE_ORDER) {
    const family = SCOPE_BY_HELPER[scope] ?? []
    if (family.some((name) => names.has(name))) return scope
  }
  return null
}

/** Helpers that resolve a caller instead of refusing one: a file that calls only these is ungated. */
const RESOLVERS = new Set(['resolvePrincipal'])

export function gatesOf(src) {
  return [...src.matchAll(GATE)]
    .filter((m) => !RESOLVERS.has(m[1]))
    .map((m) => `${m[1]}(${m[2].replace(/\s+/g, ' ').trim()})`)
}

/** The file a handler re-exports its methods from, when it is a shim. */
export function shimTarget(src, file) {
  const m = /export \{[^}]*\}\s*from\s*'([^']+)'/.exec(src)
  if (!m || !m[1].startsWith('.')) return null
  const base = resolve(dirname(file), m[1])
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'route.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/** A module file for a resolved import base, in the order a bundler would try it. */
function moduleFile(base) {
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/**
 * The body of an exported function or const in a module, by the name it exports.
 *
 * Scoped to the helper the route actually calls, not to the module: a route that imports `notFound`
 * from the forms guard was reading every gate in that guard as its own, which made a public form
 * route look gated by a member helper it never calls.
 */
function exportedBody(src, name) {
  const decl = new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let)\\s+${name}\\b`).exec(src)
  if (!decl) return null
  const open = src.indexOf('{', decl.index)
  if (open < 0) return null
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') {
      depth--
      if (depth === 0) return src.slice(decl.index, i + 1)
    }
  }
  return null
}

/**
 * The gates inside the server helpers this file imports and calls, one level down.
 *
 * Only `@/server/...` and relative imports are followed: a route's gate is a server helper it calls,
 * and following `@/lib/...` as well would pull every utility's own guard into every route that
 * imports it. A name imported but never called is not a gate, and only the called helper's own body
 * is read, never the rest of its module.
 */
export function helperGates(src, file) {
  const out = []
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g)) {
    const spec = m[2]
    if (!spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('@/server/')) continue
    const base = spec.startsWith('@/')
      ? resolve(process.cwd(), 'apps/web/src', spec.slice(2))
      : resolve(dirname(file), spec)
    const target = moduleFile(base)
    if (!target) continue
    const text = readFileSync(target, 'utf8')
    for (const raw of m[1].split(',')) {
      const name = raw
        .trim()
        .split(/\s+as\s+/)
        .pop()
      if (!name || !new RegExp(`\\b${name}\\s*\\(`).test(src)) continue
      const body = exportedBody(text, name)
      if (body) out.push(...gatesOf(body))
    }
  }
  return out
}

/**
 * Every gate call this file enforces.
 *
 * Its own, plus its re-export target's when it is a shim. A file that gates nothing itself may gate
 * through a helper it calls, one hop down (#7017) - and only then is the helper read, because a
 * helper imported for something else says nothing about who may call this route.
 */
export function gatesFor(file) {
  const src = readFileSync(file, 'utf8')
  const target = shimTarget(src, file)
  const own = [...gatesOf(src), ...(target ? gatesOf(readFileSync(target, 'utf8')) : [])]
  return own.length > 0 ? own : helperGates(src, file)
}

/**
 * What this handler's own gate calls say its access is.
 *
 * `reason` is the entry from scripts/access-exemptions.json when the route has one. A handler that
 * calls no gate this check knows has nothing to derive from: with a reason it is public by design
 * or by possession, and without one it is a handler nothing says who may call, which the caller
 * reports rather than papers over.
 */
export function deriveAccess(file, reason = null) {
  const gates = gatesFor(file)
  const possession = gates.some((g) => scopeOf([g]) === 'possession')
  const caller = gates.some(
    (g) => scopeOf([g]) !== 'possession' && !NON_CALLER_GATES.has(g.slice(0, g.indexOf('('))),
  )
  if (!caller) {
    // With no gate, the only evidence of scope is the reason the route is public: a token or hash
    // in the address is a possession, and a surface that exists before anyone has a session is
    // public. A route with neither is ungated, and the caller reports it rather than declaring it.
    const byReason =
      reason === 'possession-credential'
        ? 'possession'
        : reason === 'public-by-design'
          ? 'public'
          : null
    return {
      public: true,
      scope: possession ? 'possession' : (byReason ?? 'public'),
      capabilities: [],
      ungated: gates.length === 0 && reason === null,
    }
  }
  return {
    public: false,
    scope: scopeOf(gates) ?? 'actor',
    capabilities: capabilitiesFor(gates, file),
    ungated: false,
  }
}

/**
 * The declaration source for a derived access, formatted the way prettier would print it.
 *
 * prettier keeps the object on one line when the whole statement fits `.prettierrc`'s 100 columns,
 * and breaks every property onto its own line when it does not - so a declaration written in the
 * other form is a change the format gate would rewrite. The two forms below are that rule, applied.
 */
export function renderDeclaration(access, exported = false) {
  const kw = exported ? 'export const' : 'const'
  const props = ['public: ' + (access.public ? 'true' : 'false'), `scope: '${access.scope}'`]
  const caps = access.capabilities
  if (!access.public) {
    if (caps.length === 1) props.push(`capability: '${caps[0]}'`)
    else if (caps.length > 1) props.push(`capabilities: [${caps.map((c) => `'${c}'`).join(', ')}]`)
  }
  const inline = `${kw} access = { ${props.join(', ')} } as const`
  if (inline.length <= PRINT_WIDTH) return inline

  const lines = [`${kw} access = {`]
  for (const prop of props) {
    const line = `  ${prop},`
    if (line.length <= PRINT_WIDTH) {
      lines.push(line)
      continue
    }
    const array = /^capabilities: \[(.*)\]$/.exec(prop)
    if (!array) {
      lines.push(line)
      continue
    }
    lines.push('  capabilities: [')
    for (const id of array[1].split(', ')) lines.push(`    ${id},`)
    lines.push('  ],')
  }
  lines.push('} as const')
  return lines.join('\n')
}

/** The same declaration on one line, for a message someone pastes. */
export function inlineDeclaration(access) {
  return renderDeclaration(access)
    .replace(/\n\s*/g, ' ')
    .replace(/,\s*\} as const$/, ' } as const')
}

const quoted = (value) => `'${value}'`

/**
 * Where in a handler a declaration belongs: after the imports, before the first statement - and
 * before any comment attached to that statement, so a `/** GET /api/x *\/` block stays on its
 * handler instead of drifting onto the declaration.
 */
export function declarationSlot(src) {
  const lines = src.split('\n')
  const isComment = (line) => /^\s*(\/\/|\/\*|\*)/.test(line)
  let lastImport = -1
  let inBlock = false
  let i = 0
  for (; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (inBlock) {
      if (trimmed.includes('*/')) inBlock = false
      continue
    }
    if (trimmed === '' || trimmed.startsWith('//')) continue
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlock = true
      continue
    }
    if (/^import\b/.test(trimmed)) {
      let j = i
      while (
        j < lines.length &&
        !/from\s+'[^']+'\s*;?$/.test(lines[j]) &&
        !/^import\s+'[^']+'\s*;?$/.test(lines[j].trim())
      ) {
        j++
      }
      lastImport = j
      i = j
      continue
    }
    break
  }
  if (lastImport < 0) return i
  let at = i
  while (at - 1 > lastImport && isComment(lines[at - 1])) at--
  return at
}

/** The span of the existing declaration, or null when the file has none. */
function declarationSpan(src) {
  const start = src.search(/^(?:export )?const access\s*=\s*\{/m)
  if (start < 0) return null
  const open = src.indexOf('{', start)
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') {
      depth--
      if (depth === 0) {
        const tail = /^\s*(?:as const)?\s*\n?/.exec(src.slice(i + 1))
        return { start, end: i + 1 + (tail ? tail[0].length : 0) }
      }
    }
  }
  return null
}

/**
 * The handler's source with its declaration written to match its gate, or null when there is no
 * gate to write one from.
 *
 * The declaration is derived, never hand-written: `deriveAccess` reads the gate calls and this puts
 * the result where a reader looks for it - after the imports, before the first statement, and before
 * any comment attached to that statement, so a `GET` docblock stays on its handler.
 *
 * The shape it writes is `export const access`, because that is the shape the registry consumes
 * (#6667): `apps/web/src/hub/handlers-registry.ts` imports the module and carries `mod.access` onto
 * the route entry. Writing a bare `const access` here would leave the registry reading undefined on
 * every route while the file still looked declared.
 */
export function withDeclaration(file, reason = null) {
  const access = deriveAccess(file, reason)
  if (access.ungated) return { text: null, access }
  const src = readFileSync(file, 'utf8')
  const rendered = renderDeclaration(access, carriedByRegistry(file))
  const span = declarationSpan(src)
  if (span) {
    const rest = src.slice(span.end).replace(/^\n+/, '')
    const text = `${src.slice(0, span.start)}${rendered}\n\n${rest}`
    return { text, access, replaced: true }
  }
  const lines = src.split('\n')
  const slot = declarationSlot(src)
  const before = lines.slice(0, slot)
  while (before.length > 0 && before[before.length - 1].trim() === '') before.pop()
  const after = lines.slice(slot)
  const text = [
    ...before,
    ...(before.length > 0 ? [''] : []),
    ...rendered.split('\n'),
    '',
    ...after,
  ].join('\n')
  return { text, access, replaced: false }
}

/**
 * Write every handler's declaration from its gate, and return what changed.
 *
 * `ungated` is the list this cannot write: a handler that calls no gate the check knows has nothing
 * to derive from, and a declaration invented for it would state an access nobody proved.
 */
export function writeDeclarations(root = 'apps/web/src/server/handlers', exemptions = []) {
  const written = []
  const ungated = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) walk(p)
      else if (name === 'route.ts') {
        const route = relative(root, dirname(p)).split('\\').join('/')
        const reason = exemptions.find((e) => e.route === route)?.reason ?? null
        const { text } = withDeclaration(p, reason)
        if (text === null) {
          ungated.push(route)
          continue
        }
        if (text === readFileSync(p, 'utf8')) continue
        writeFileSync(p, text)
        written.push(route)
      }
    }
  }
  walk(root)
  return { written, ungated }
}

/**
 * The problem with one handler's declaration, or null. `reason` is its exemption entry when it has
 * one, which is what makes a public declaration explicable.
 */
export function checkFile(file, reason = null) {
  const src = readFileSync(file, 'utf8')
  const decl = declarationOf(src)
  const want = deriveAccess(file, reason)
  const rel = relative(process.cwd(), file)
  const where = 'the file'

  // The registry imports every handler module and carries its declaration onto the route, so an
  // exported declaration is consumed there and is not an unused export (#6667). The finding stays for
  // an export nothing carries - a handler the route table does not import, or a file that is not a
  // route - which is the case this rule was written for: an export nobody reads is what raises the
  // unused-exports ceiling and hides the next real finding under it.
  if (/^export const access\s*=/m.test(src) && !carriedByRegistry(file)) {
    return `${rel} exports its access declaration, and nothing carries it: the route-access registry does not import this module and read its access, so make it \`const access\` rather than \`export const access\``
  }

  if (want.ungated) {
    if (decl) {
      return `${rel} declares access but calls no gate this check knows, so nothing proves the declaration`
    }
    return `${rel} declares no access and calls no gate this check knows, so nothing says who may call it: add the gate, or declare it public with a reason in scripts/access-exemptions.json`
  }

  if (!decl) {
    return `${rel} declares no access: add \`${inlineDeclaration(want)}\`, which is what its gate asks for`
  }

  if (decl.public === null) {
    return `${rel} declares no public flag: add \`public: ${want.public}\``
  }
  if (decl.public !== String(want.public)) {
    return want.public
      ? `${rel} declares public: false but calls no gate in ${where}`
      : `${rel} declares public: true but calls a gate in ${where}, which refuses a caller with no principal`
  }

  // A path the inventory lists as answering without a session cannot be declared as one a member has
  // to reach, whatever its gates resolve to: the page is served to a visitor who has no session, and
  // a declaration that says otherwise is the shape the next handler copies (#7370 follow-up).
  if (decl.public === 'false' && isPublicPath(routeOf(file))) {
    return `${rel} declares public: false, but its path is in PUBLIC_ROUTES in ${GUARD_FILE}: a route that answers without a session is public`
  }

  if (decl.scope === null) {
    return `${rel} declares no scope: its gate proves ${quoted(want.scope)}, so add \`scope: ${quoted(want.scope)}\``
  }
  if (decl.scope !== want.scope) {
    return `${rel} declares scope ${quoted(decl.scope)} but its gate proves ${quoted(want.scope)}`
  }

  const declared = decl.capability ? [decl.capability] : decl.capabilities
  const extra = declared.filter((c) => !want.capabilities.includes(c))
  if (extra.length > 0) {
    return `${rel} declares capability ${extra.map(quoted).join(', ')} but no gate call in ${where} names it`
  }
  const missing = want.capabilities.filter((c) => !declared.includes(c))
  if (missing.length > 0) {
    return `${rel} leaves out ${missing.map(quoted).join(', ')}, which its gate asks for`
  }
  if (declared.length > 1 && decl.capability) {
    return `${rel} declares capability ${quoted(decl.capability)} as one id and its gate asks for ${want.capabilities.length}`
  }
  return null
}

/**
 * Reasons a handler may call no gate at all. Closed, and each one is checkable from outside the
 * row: `possession-credential` means the token or hash in the address is the whole credential,
 * `public-by-design` means the surface exists before anyone has a session.
 */
export const EXEMPT_REASONS = new Set(['possession-credential', 'public-by-design'])

/**
 * Every handler, not only the ones that declare `access` (#6667). A route file with no declaration
 * fails here even when it gates: the gate is the enforcement and the declaration is the record, and
 * a handler that keeps only the first is one a reader has to open to understand.
 *
 * An exemption is a statement of fact with a reason from the closed set, and it goes stale the same
 * way a declaration does: an entry naming a handler that now gates is a problem, not a leftover,
 * because the next reader would trust it.
 */
export function checkCoverage(root, exemptions = []) {
  const problems = []
  const used = new Set()
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) walk(p)
      else if (name === 'route.ts') {
        const route = relative(root, dirname(p)).split('\\').join('/')
        const exemption = exemptions.find((e) => e.route === route)
        if (exemption) {
          if (!EXEMPT_REASONS.has(exemption.reason)) {
            problems.push(
              `${relative(process.cwd(), p)} is exempt with the reason "${exemption.reason}", which is not one of ${[...EXEMPT_REASONS].join(', ')}`,
            )
          }
          const derived = deriveAccess(p, exemption.reason)
          if (derived.public) {
            used.add(route)
            const want = exemption.reason === 'possession-credential' ? 'possession' : 'public'
            if (derived.scope !== want) {
              problems.push(
                `scripts/access-exemptions.json gives "${route}" the reason "${exemption.reason}", but its gate proves scope '${derived.scope}': the reason and the declaration disagree`,
              )
            }
          } else
            problems.push(
              `scripts/access-exemptions.json exempts "${route}", but that handler calls a gate that resolves a caller and is not public: remove the entry`,
            )
        }
        const problem = checkFile(p, exemption?.reason ?? null)
        if (problem) problems.push(problem)
      }
    }
  }
  walk(root)
  for (const e of exemptions)
    if (!used.has(e.route))
      problems.push(
        `scripts/access-exemptions.json exempts "${e.route}", which is not a handler without a gate: remove the entry`,
      )
  return { problems, exempted: used.size }
}

export function checkTree(root = 'apps/web/src/server/handlers', exemptions = []) {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) walk(p)
      else if (name === 'route.ts') {
        const route = relative(root, dirname(p)).split('\\').join('/')
        const problem = checkFile(p, exemptions.find((e) => e.route === route)?.reason ?? null)
        if (problem) out.push(problem)
      }
    }
  }
  walk(root)
  return out
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  // `LH_GATE_ROOT` points the scan at another tree, the way the other gates do, which is how
  // `gates-fail-on-findings.test.mjs` plants a handler and reads this gate's exit code. Without it
  // the scan is the one it has always been: the handlers under the checkout, by relative path.
  const gateRoot = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : null
  const root =
    args.find((a) => !a.startsWith('--') && !a.startsWith('/')) ??
    (gateRoot ? join(gateRoot, HANDLERS) : HANDLERS)
  if (!existsSync(root)) {
    console.error(`access declarations: ${root} is not in this tree, so no handler was read`)
    process.exit(2)
  }
  // The exemption list belongs to the tree being scanned: a fixture that names no exemptions must
  // not inherit the checkout's, where every entry would read as a leftover on a tree it never
  // described.
  const exemptionsFile = gateRoot
    ? join(gateRoot, 'scripts', 'access-exemptions.json')
    : join(dirname(fileURLToPath(import.meta.url)), 'access-exemptions.json')
  const exemptions = existsSync(exemptionsFile) ? JSON.parse(readFileSync(exemptionsFile, 'utf8')) : []
  if (args.includes('--write')) {
    const { written, ungated } = writeDeclarations(root, exemptions)
    console.log(
      `access declarations: wrote ${written.length} declaration(s); ${ungated.length} handler(s) call no gate this check knows and were left for a decision`,
    )
    for (const route of ungated) console.log(`  no gate: ${route}`)
    process.exit(ungated.length === 0 ? 0 : 1)
  }
  const printIndex = args.indexOf('--print')
  if (printIndex >= 0) {
    const file = join(root, args[printIndex + 1], 'route.ts')
    const route = args[printIndex + 1]
    const access = deriveAccess(file, exemptions.find((e) => e.route === route)?.reason ?? null)
    console.log(
      access.ungated
        ? `${route}: no gate this check knows, so there is no declaration to derive`
        : renderDeclaration(access),
    )
    process.exit(0)
  }
  const declared = checkTree(root, exemptions)
  const coverage = checkCoverage(root, exemptions)
  const problems = [...new Set([...declared, ...coverage.problems])]
  for (const p of problems) console.error(p)
  console.log(
    `access declarations: ${problems.length === 0 ? 'every handler declares what its gate enforces' : `${problems.length} handler(s) do not declare what their gate enforces`}; ${coverage.exempted} handler(s) call no gate and are public with a reason`,
  )
  process.exit(problems.length === 0 ? 0 : 1)
}
