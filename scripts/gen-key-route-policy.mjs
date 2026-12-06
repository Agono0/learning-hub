#!/usr/bin/env node
/**
 * Which routes an API key may reach at all, and what bounds it there.
 *
 * A key is admitted by `requirePrincipal` on identity alone: the call reads the caller and, when no
 * capability is named, asks nothing about the key's scopes. Routes that name a capability, or that
 * call a helper which reads the key's scopes or refuses it (`pageScope`, `requireKeyHolds`,
 * `requireSessionPrincipal`, `requireWorkspaceMember`, `requireLearner`, ...), bound the key
 * themselves. Every other route answers a key on identity alone, and the key's owner's seat decides
 * the rest.
 *
 * This file derives that split from the code rather than from a list someone keeps by hand: for
 * every app route it reads the handler the route re-exports, and classifies each method by what the
 * handler's own body does - including one level of local helper, because `requireLearner` and
 * `requireSessionOnly` are where two routes really do their bounding. `apps/web/src/lib/
 * key-route-policy.json` is the generated result and `apps/web/tests/key-route-policy.test.ts`
 * regenerates it and compares, so a route added without a policy fails the gate instead of shipping.
 *
 * Policies, per route and method:
 *   'capability' - the method calls `requirePrincipal` with a capability, so the key's scopes are read
 *   'bounded'    - the method calls a helper that reads the key's scopes or refuses the key
 *   'refuse'     - the method resolves an identity and nothing reads the key's scopes
 *   'unrecognised' - no identity call was found in the method. This is a statement about the
 *                  generator, not about the route: a handler that authenticates through a helper
 *                  the lists below do not name lands here, so it must never be read as "public".
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const defaultRoot = resolve(here, '..')

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

/** Helpers that bound a key themselves, or refuse it outright, wherever they are imported from. */
const KEY_AWARE_HELPERS = [
  'pageScope(',
  'requireKeyHolds(',
  'requireKeyCapability(',
  'requirePageAccess(',
  'requireWorkspaceWriteSeat(',
  'requireWorkspaceMember(',
  'requireSessionPrincipal(',
  'principalRefusal(',
]

/**
 * Helpers that take the capability the caller must hold as a string argument, so a method that calls
 * one is `capability:<name>` for the same reason `requirePrincipal(req, { capability })` is: the
 * key's own capabilities are read, not only its identity.
 *
 * `sourceFor` (`server/handlers/reading/guard.ts`) is the reading family's per-row door. It is a
 * helper rather than a `requirePrincipal` argument because the workspace it checks is the row's,
 * not the request's: it 404s a key pinned to another workspace with the same answer a missing row
 * gets, then asks `mayDo` -> `hasCapability` for the name the call site hands it. Before this list
 * existed the generator read the routes as `refuse` - a key admitted on identity alone - which is
 * the opposite of what the code does with a key that lacks the capability.
 */
const CAPABILITY_CALLS = [
  'sourceFor',
  // The LMS identity helpers take the capability as their trailing argument, the same shape as
  // `requirePrincipal(req, { capability })` one layer down: `courseActor(req, 'exam.sit')` and
  // `readCourseJson(req, schema, 'content.create')` hand it straight to `requirePrincipal`, so a
  // curriculum route that names one is `capability:<name>` and not a key admitted on identity.
  'courseActor',
  'readCourseJson',
  'bindCourseActor',
]

/**
 * The capability a method names through one of {@link CAPABILITY_CALLS}, or null.
 *
 * Only a quoted literal in the argument list counts, and the last one wins, because the capability
 * is the trailing argument: `sourceFor(principal, id, 'content.read')`. A call that hands the name
 * in as a variable says nothing this file can read, and is left to the other rules.
 */
function capabilityNamedByCall(body) {
  for (const name of CAPABILITY_CALLS) {
    const re = new RegExp(`(?:^|[^.\\w])${name}\\(([^)]*)\\)`, 'g')
    for (const call of body.matchAll(re)) {
      const quoted = [...call[1].matchAll(/'([a-z][\w]*(?:\.[\w]+)+)'/g)].map((m) => m[1])
      if (quoted.length > 0) return quoted[quoted.length - 1]
    }
  }
  return null
}

/** Calls that resolve who is asking. */
const IDENTITY_CALLS = [
  'requirePrincipal(',
  'resolvePrincipal(',
  'requireSessionPrincipal(',
  'principalRefusal(',
  // The classroom family's identity door (apps/web/src/server/classroom.ts): it reads the caller and
  // throws when there is none, then `classroomStaff` checks the course roster. Without this the
  // gradebook, queue, guardian-preview and overview routes were counted as `unrecognised`, which
  // read as public.
  'classroomCaller(',
  // The curriculum family's other identity door: `courseActor(req)` and `readCourseJson(req, schema)`
  // call `requirePrincipal` themselves, and only when a call site passes a capability do they bound
  // the key - which `capabilityNamedByCall` reads first. Called bare, they resolve identity and
  // nothing more, so the route is `refuse`, not `unrecognised`.
  'courseActor(',
  'readCourseJson(',
  // The social family's door and its three wrappers: `callerOf` calls `requirePrincipal(req)` and the
  // others go through it. None reads the key's scopes; `callerAlias` and `bindCaller` compare a
  // claimed handle to the caller's own, which is a body check and not a key bound.
  'callerOf(',
  'bindCaller(',
  'callerAlias(',
  'withSessionAlias(',
  // The exam family's door: `examRequest` calls `requirePrincipal(req)` and then resolves the
  // workspace from the principal. Identity plus a workspace, no scope read.
  'examRequest(',
  // `callerRefusal` resolves the principal and asks whether it holds the course-staff capability.
  // That is the caller's role, not the key's scopes, so the route stays identity-only.
  'callerRefusal(',
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walk(full, out)
    else if (name === 'route.ts') out.push(full)
  }
  return out
}

/** Split a module into its exported top-level functions. */
function exportedBodies(source) {
  const re = /^(?:export\s+)?(?:async\s+)?(?:function|const)\s+([A-Za-z0-9_]+)/gm
  const marks = []
  let m
  while ((m = re.exec(source))) marks.push({ name: m[1], start: m.index })
  const bodies = new Map()
  for (let i = 0; i < marks.length; i += 1) {
    const end = i + 1 < marks.length ? marks[i + 1].start : source.length
    bodies.set(marks[i].name, source.slice(marks[i].start, end))
  }
  return bodies
}

/** The module a handler re-exports this method from, or null. `export { DELETE } from '../x/route'`. */
function reExportSpec(source, method) {
  const re = new RegExp(`export\\s*\\{[^}]*\\b${method}\\b[^}]*\\}\\s*from\\s*'([^']+)'`)
  return re.exec(source)?.[1] ?? null
}

/** Resolve a relative re-export spec against the module that names it. */
function reExportTarget(handlerFile, spec) {
  const base = resolve(dirname(handlerFile), spec)
  for (const candidate of [`${base}.ts`, join(base, 'index.ts'), join(base, 'route.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {
      // try the next shape
    }
  }
  return null
}

/** Split a handler module into its exported method bodies. */
function methodBlocks(source) {
  const bodies = exportedBodies(source)
  const blocks = new Map()
  for (const method of METHODS) if (bodies.has(method)) blocks.set(method, bodies.get(method))
  return blocks
}

/** Helpers that read the key's own scopes, or refuse a key outright. */
const SCOPE_BOUND_HELPERS = [
  'pageScope(',
  'requireKeyHolds(',
  'requireKeyCapability(',
  'requirePageAccess(',
  'requireWorkspaceWriteSeat(',
  'requireSessionPrincipal(',
  'requireSessionOnly(',
]

/** Helpers that check the caller's seat or the key's workspace pin, and never the key's scopes. */
const SEAT_BOUND_HELPERS = [
  'requireWorkspaceMember(',
  'requireWorkspaceWriteSeat(',
  // A course roster row, not a workspace seat, but the same shape: it answers for the caller and
  // never reads the key's scopes, so a key inherits the role of whoever owns it.
  'classroomStaff(',
]

/**
 * What a body does with a key: 'scopes' when it reads the key's own scopes or refuses a key,
 * 'seat' when it only checks a seat or the workspace pin, null when it does neither.
 *
 * The difference is the whole finding: a seat check answers for the key's OWNER, so a key inherits
 * everything its owner may do and its scopes bound nothing. A seat-only route is therefore not a
 * bound at all, and the generated table says so instead of counting it as safe.
 */
function keyBoundReason(body) {
  const scopeHelper = SCOPE_BOUND_HELPERS.find((name) => body.includes(name))
  if (scopeHelper) return { kind: 'scopes', reason: scopeHelper.slice(0, -1) }
  if (body.includes("via === 'api_key'") && body.includes('hasCapability('))
    return { kind: 'scopes', reason: 'key-scope-check' }
  const seatHelper = SEAT_BOUND_HELPERS.find((name) => body.includes(name))
  if (seatHelper) return { kind: 'seat', reason: seatHelper.slice(0, -1) }
  if (body.includes("via === 'api_key'")) return { kind: 'seat', reason: 'key-pin-check' }
  return null
}

/** The local module a handler imports `name` from, resolved to a file, or null. */
function definingModule(root, handlerFile, name) {
  const source = readFileSync(handlerFile, 'utf8')
  const re = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*'([^']+)'`, 'g')
  let m
  while ((m = re.exec(source))) {
    const names = m[1].split(',').map((n) =>
      n
        .trim()
        .split(/\s+as\s+/)
        .pop(),
    )
    if (!names.includes(name)) continue
    const spec = m[2]
    let base = null
    if (spec.startsWith('@/')) base = join(root, 'apps/web/src', spec.slice(2))
    else if (spec.startsWith('.')) base = resolve(dirname(handlerFile), spec)
    if (!base) return null
    for (const candidate of [`${base}.ts`, join(base, 'index.ts'), join(base, 'route.ts')]) {
      try {
        if (statSync(candidate).isFile()) return candidate
      } catch {
        // try the next shape
      }
    }
  }
  return null
}

/** Calls that resolve identity rather than bounding a key. A bound is something else. */
const IDENTITY_NAMES = new Set([
  'requirePrincipal',
  'resolvePrincipal',
  'principalRefusal',
  'isInProcess',
])

/** True when the method calls `name` as a function, not as a constructor. */
function callsHelper(body, name) {
  return new RegExp(`(?:^|[^.\\w])${name}\\(`).test(body)
}

/** The name of a helper the method calls that bounds the key, looking one import deep. */
function helperBounds(root, handlerFile, body) {
  let seat = null
  const source = readFileSync(handlerFile, 'utf8')
  const imported = [...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'[^']+'/g)]
    .flatMap((m) =>
      m[1].split(',').map((n) =>
        n
          .trim()
          .split(/\s+as\s+/)
          .pop(),
      ),
    )
    .filter(Boolean)
  for (const name of imported) {
    if (IDENTITY_NAMES.has(name)) continue
    if (!callsHelper(body, name)) continue
    const module = definingModule(root, handlerFile, name)
    if (!module) continue
    const helperBody = exportedBodies(readFileSync(module, 'utf8')).get(name)
    // Only a helper whose OWN body bounds the key counts. A module that merely contains a bound
    // somewhere (lib/api.ts holds `ApiError` next to other helpers) is not a bound on this call.
    if (helperBody) {
      const bound = keyBoundReason(helperBody)
      if (bound?.kind === 'scopes') return { kind: 'scopes', reason: name }
      if (bound?.kind === 'seat') seat = { kind: 'seat', reason: name }
      const inner = bound ? null : helperVerdict(helperBody)
      if (inner?.kind === 'capability') return { kind: 'capability', reason: inner.reason ?? name }
      if (inner?.kind === 'refuse') return { kind: 'refuse', reason: name }
    }
  }
  return seat
}

/** True when a helper defined in the same file as the handler bounds the key. */
/**
 * What a helper's own body declares, one level down: the capability it names, the bound it applies,
 * or the identity it resolves. Without the identity arm, a method that calls a local helper which
 * calls `requirePrincipal` itself was `unrecognised` - the measurement stopped at the method body.
 */
function helperVerdict(helperBody) {
  const calls = helperBody.match(/requirePrincipal\([\s\S]*?\)/g) ?? []
  const capability = calls.map((call) => /capability:\s*'([^']+)'/.exec(call)?.[1]).find(Boolean)
  if (capability) return { kind: 'capability', reason: capability }
  if (calls.some((call) => call.includes('capability:'))) return { kind: 'capability' }
  const bound = keyBoundReason(helperBody)
  if (bound) return bound
  if (IDENTITY_CALLS.some((call) => helperBody.includes(call))) return { kind: 'refuse' }
  return null
}

function sameFileBounds(handlerFile, body) {
  let seat = null
  const bodies = exportedBodies(readFileSync(handlerFile, 'utf8'))
  for (const [name, helperBody] of bodies) {
    if (METHODS.includes(name) || IDENTITY_NAMES.has(name)) continue
    if (!callsHelper(body, name)) continue
    const bound = keyBoundReason(helperBody)
    if (bound?.kind === 'scopes') return { kind: 'scopes', reason: name }
    if (bound?.kind === 'seat') seat = { kind: 'seat', reason: name }
    const inner = bound ? null : helperVerdict(helperBody)
    if (inner?.kind === 'capability') return { kind: 'capability', reason: inner.reason ?? name }
    if (inner?.kind === 'refuse') return { kind: 'refuse', reason: name }
  }
  return seat
}

/** The policy one method's body declares. */
export function policyOfBody(body, root = defaultRoot, handlerFile = null) {
  if (body === undefined) return 'unrecognised'
  const calls = body.match(/requirePrincipal\([\s\S]*?\)/g) ?? []
  const capability = calls.map((call) => /capability:\s*'([^']+)'/.exec(call)?.[1]).find(Boolean)
  if (capability) return `capability:${capability}`
  if (calls.some((call) => call.includes('capability:'))) return 'capability'
  const named = capabilityNamedByCall(body)
  if (named) return `capability:${named}`
  const direct = keyBoundReason(body)
  if (direct) return `${direct.kind}:${direct.reason}`
  if (handlerFile) {
    const helper = helperBounds(root, handlerFile, body) ?? sameFileBounds(handlerFile, body)
    if (helper) {
      if (helper.kind === 'capability') return helper.reason ? `capability:${helper.reason}` : 'capability'
      if (helper.kind === 'refuse') return 'refuse'
      return `${helper.kind}:${helper.reason}`
    }
  }
  if (IDENTITY_CALLS.some((call) => body.includes(call))) return 'refuse'
  return 'unrecognised'
}

/** The handler module an app route re-exports, resolved to a file, or null. */
function handlerFileFor(root, appRoute) {
  const source = readFileSync(appRoute, 'utf8')
  const m = /from\s+'@\/server\/handlers\/([^']+)'/.exec(source)
  if (!m) return null
  const base = join(root, 'apps/web/src/server/handlers', m[1])
  for (const candidate of [`${base}.ts`, join(base, 'route.ts'), `${base}/route.ts`]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {
      // try the next shape
    }
  }
  return null
}

/** `/api/pages/[id]` for `apps/web/app/api/pages/[id]/route.ts`. */
function pathFor(root, appRoute) {
  const rel = relative(join(root, 'apps/web/app'), appRoute).replace(/\/route\.ts$/, '')
  return `/${rel}`
}

/**
 * Build the policy for every app route under `apps/web/app`.
 *
 * A route whose handler cannot be resolved is classified `refuse` rather than skipped: a route the
 * generator cannot read is a route it cannot vouch for, and a key must not reach it by default.
 */
export function buildKeyRoutePolicy(root = defaultRoot) {
  const appRoutes = walk(join(root, 'apps/web/app')).sort()
  const routes = {}
  const counts = {
    routes: 0,
    methods: 0,
    refuse: 0,
    scopes: 0,
    seat: 0,
    capability: 0,
    unrecognised: 0,
  }
  const unresolved = []
  for (const appRoute of appRoutes) {
    const path = pathFor(root, appRoute)
    const shim = readFileSync(appRoute, 'utf8')
    const exported = METHODS.filter((method) =>
      new RegExp(`\\b${method}\\b`).test(shim.split('export const runtime')[0]),
    )
    const handler = handlerFileFor(root, appRoute)
    if (!handler) unresolved.push(path)
    const blocks = handler ? methodBlocks(readFileSync(handler, 'utf8')) : new Map()
    const policy = {}
    for (const method of exported.length > 0 ? exported : METHODS) {
      let block = blocks.get(method)
      if (handler && block === undefined) {
        // A handler that re-exports a method has no body of its own: the module it names does.
        // Following that is mechanical - the name is written in the source - so it is read rather
        // than guessed, and a route whose handler lives one module over stops reading as unmeasured.
        const spec = reExportSpec(readFileSync(handler, 'utf8'), method)
        const target = spec ? reExportTarget(handler, spec) : null
        if (target) block = methodBlocks(readFileSync(target, 'utf8')).get(method)
      }
      const verdict = handler ? policyOfBody(block, root, handler) : 'refuse'
      policy[method] = verdict
      counts[verdict.split(':')[0]] += 1
      counts.methods += 1
    }
    routes[path] = policy
    counts.routes += 1
  }
  return { routes, counts, unresolved }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = process.argv.includes('--write')
  const { routes, counts, unresolved } = buildKeyRoutePolicy()
  const body = {
    $comment:
      'Generated by scripts/gen-key-route-policy.mjs. Do not edit by hand: run the script with --write.',
    counts,
    routes,
  }
  if (write) {
    const out = resolve(defaultRoot, 'apps/web/src/lib/key-route-policy.json')
    writeFileSync(out, `${JSON.stringify(body, null, 2)}\n`)
    console.log(`wrote ${out}`)
  }
  console.log(JSON.stringify(counts))
  console.log(`unresolved handlers: ${unresolved.length} ${unresolved.slice(0, 5).join(' ')}`)
  for (const path of [
    '/api/pages',
    '/api/decks',
    '/api/focus',
    '/api/admin/audit/retention',
    '/api/access/links',
    '/api/chunks',
    '/api/resurface',
  ]) {
    console.log(path, JSON.stringify(routes[path]))
  }
}
