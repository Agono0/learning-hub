#!/usr/bin/env node
/**
 * Which routes an API key may reach at all, and what bounds it there.
 *
 * A key is admitted by `requirePrincipal` on identity alone: the call reads the caller and, when no
 * capability is named, asks nothing about the key's scopes. Routes that name a capability, or that
 * call a helper which reads the key's capabilities or scopes or refuses it (`pageScope`,
 * `requireKeyHolds`, `requireSessionPrincipal`, `requireWorkspaceMember`, `requireLearner`, ...),
 * bound the key themselves. Every other route answers a key on identity alone, and the key's owner's
 * seat decides the rest.
 *
 * This file derives that split from the code rather than from a list someone keeps by hand: for
 * every app route it reads the handler the route re-exports, and classifies each method by what the
 * handler's own body does - including one level of local helper, because `requireLearner` and
 * `requireSessionOnly` are where two routes really do their bounding. `apps/web/src/lib/
 * key-route-policy.json` is the generated result and `apps/web/tests/key-route-policy.test.ts`
 * regenerates it and compares, so a route added without a policy fails the gate instead of shipping.
 *
 * Policies, per route and method:
 *   'capability:<name>' - the method, or a helper it calls, asks for the capability `<name>`: the
 *                         key's own capabilities are read, so a key that lacks it is refused
 *   'capability'        - it asks for a capability whose name is a constant or a variable, so the
 *                         generator can say a capability is read but not which one
 *   'scopes:<helper>'   - a helper bounds the key without naming one capability: a page need plus an
 *                         operation floor, or a refusal of every key
 *   'seat:<helper>'     - a helper checks a seat or the workspace pin, and never the key's scopes
 *   'refuse'            - the method resolves an identity and nothing reads the key's scopes
 *   'refuse:key-refused' - the method refuses every key outright, before any check: the test guards
 *                         a throw and asks nothing beyond the credential. It is the strongest bound
 *                         in the table, and the one a substring match cannot see (`refusesEveryKey`)
 *   'public'            - the method resolves an identity it does not need, because the credential
 *                         is in the request itself: a share link's token, not who is calling. No key
 *                         is admitted by asking, so the answer says that instead of `refuse`
 *   'unrecognised'      - no identity call was found in the method. This is a statement about the
 *                         generator, not about the route: a handler that authenticates through a
 *                         door the list below does not name lands here, so it is never a verdict
 *                         that the route is public.
 *
 * A method that gates through a page bound (`pageScope`, `requirePageAccess`) needs one thing more
 * than its policy string can say: which capabilities a key is judged on. The bound is the page need
 * the call site names and a floor the operation adds, and the two names it is built from are read
 * from `pages/route.ts` - `LEGACY_KEY_NEED_FLOOR` (a key is judged on those needs as
 * `content.read`) and `KEY_WRITE_CAPABILITY` (added for a write) - never repeated here. `bounds`
 * carries that pair per method as `{ need, write, keyNeeds }`, so a `scopes:pageScope` line says
 * what the key must hold instead of only that something reads it, and a call site whose need is a
 * variable or a ternary says `need: null` rather than a name this file cannot read.
 *
 * A route whose method body cannot be read at all - no handler re-export, and no local body for the
 * method - is not given a policy: the build fails. `refuse` is an answer about a route the file
 * could read, and a route it cannot read is a question.
 *
 * The classification is read from the check itself, never from what a helper is called. That is the
 * whole difference between `requireKeyHolds` reading as a scope check and being a capability check:
 * its body refuses a session untouched and asks `hasCapability(principal, capability)` for a key
 * (`apps/web/src/lib/auth.ts:175`), so a route that gates through it names a capability, and the key
 * is bounded by the one it names.
 *
 * The same rule decides a refusal. A body that throws for every key reads no scope and no seat, so
 * the table records it as `refuse:key-refused` and not as the `seat:key-pin-check` an earlier
 * substring test gave it: `if (principal.via === 'api_key') throw ...` and
 * `if (principal.via === 'api_key' && principal.workspaceId !== workspaceId) throw ...` share a
 * substring and are opposite answers. What separates them is the statement the test guards and the
 * conjuncts its condition adds, which is what `apiKeyTests` reads. Neither refusal answer a handler
 * writes for a key - `capability_missing` or `session_required` - is a capability read: no
 * capability would satisfy either, so a route that answers one to a key has asked for nothing.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const defaultRoot = resolve(here, '..')

/**
 * Where `public` comes from.
 *
 * `packages/core/src/permissions/guard.ts` already declares the routes that are public by design, and
 * each one carries the sentence a reader needs to check it. That list is the authority, and this file
 * reads it: the table says `public` for a route core lists, not for a route seeded here by hand.
 *
 * It used to be a hand map of two entries, both of which core already listed. The other 37 routes
 * core declares public read `unrecognised` in the table, so the document contradicted the authority
 * it names in 41 method entries and nothing failed: the one cross-check looked for `refuse` only.
 *
 * A route core lists that the code reads as bounded is a disagreement, not something to override.
 * Either the handler started gating a public route, or the bound answers one conditional question
 * about the caller instead of requiring one. The second kind is named in `CONDITIONAL_ON_PUBLIC` with
 * its reason; anything else is reported and fails the build.
 *
 * Two small maps cover what core does not:
 *
 * - `PUBLIC_NOT_IN_CORE`: routes the table calls public that `PUBLIC_ROUTES` does not list, each with
 *   the line a reader needs. A `public` with neither core nor one of these behind it fails the build.
 * - `NOT_EXPRESSIBLE`: methods that stay `unrecognised` because the table has no word for what bounds
 *   them, each with the reason. An `unrecognised` with no entry here fails the build, so the word
 *   means "cannot be written down here" and never "nobody looked".
 */
export const PUBLIC_NOT_IN_CORE = new Map([
  [
    'GET /offline',
    'the page the service worker serves when a navigation fails: the whole answer is a constant rendered from core, with no session, no database and no request read (`apps/web/app/offline/route.ts`)',
  ],
])

export const NOT_EXPRESSIBLE = new Map([
  [
    'GET /share/channels/[channelId]/manifest',
    'a hosted channel manifest: an invite-only channel serves it only to a live invite and every other channel serves it to anyone. The credential is an `x-lh-invite-token` header, not a principal, a scope, a seat or a key, and the decision is made inside `serveHostedChannelManifest` (`@learning-hub/db/share-channel-serve`), which this table has no word for',
  ],
])

export const CONDITIONAL_ON_PUBLIC = new Map([
  [
    'GET /api/share/plan/view',
    'the share token is the whole credential; `resolvePrincipal` only decides whether an invite share opens for the owner, and a signed-out reader and a key read the same payload (#3478)',
  ],
  [
    'POST /api/f/[publicId]/submit',
    "a submission to a published form, sent by whoever holds the form link; the form's own schema decides what it accepts. The route reads a principal to answer one question - the form's one-response rule - and refuses an API key before it reads the body (`key_route_ungated`), so the publicId is the only credential",
  ],
  [
    'GET /api/public/pages/[token]',
    'core lists it public and says the seat read is conditional: a session, when one is sent, answers one question - does this reader hold a seat in the publishing workspace - and a reader without one is still served unless the workspace serves members only. The generator sees the seat read and calls it a bound',
  ],
])

/** The verdict for one method, once core's list and the maps above are applied. */
function publicByDesign(method, path, read, declaredPublic) {
  const key = `${method} ${path}`
  const listed = declaredPublic?.has(path.replace(/^\//, '')) ?? false
  // `unrecognised` is this file failing to read the route's shape, and on a route core calls public that
  // is the reading to correct: the 41 entries this rule was written for all read `unrecognised`.
  // `refuse` is different - the handler does call for a principal and asks nothing more - so on a
  // core-public route it is a disagreement between the code and core's sentence, and the table does
  // not settle it by saying public.
  const unread = read === 'unrecognised' || read === 'none'
  if (listed || PUBLIC_NOT_IN_CORE.has(key)) {
    if (unread) return 'public'
    // `refuse` means the handler does call for a principal and asks nothing more, and a positive bound
    // means it asks for something. On a route core calls public both are disagreements with core's
    // sentence, unless the entry above says the read answers one conditional question - which is what
    // the share token, the form's one-response rule and the published page's seat question do.
    if (CONDITIONAL_ON_PUBLIC.has(key)) return 'public'
  }
  return read
}

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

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
  // The forms family's door: `formInScope(req, 'content.read')` hands the name to `requirePrincipal`
  // and then loads the row in the workspace the request names, so a forms route that calls it is
  // `capability:<name>` and not a key admitted on identity.
  'formInScope',
]

/**
 * Helpers that enforce one fixed capability and take none as an argument.
 *
 * `callerRefusal` in `@/server/authority` resolves the principal itself and requires
 * `COURSE_STAFF_CAPABILITY` as a constant inside its own body, so a route that gates through it
 * names no capability at the call site and was read from the read that preceded it instead. The
 * capability is stated here rather than inferred, and `authority-helpers-are-classified` fails when
 * an export from that module is missing from this map, so the next helper of the shape cannot be
 * added invisibly.
 */
export const AUTHORITY_HELPERS = {
  callerRefusal: 'courses.staff',
  // A refusal builder, not a check: listed so the suite can tell "classified as enforcing nothing"
  // from "not classified at all".
  authorityRefusal: null,
}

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
  for (const [name, capability] of Object.entries(AUTHORITY_HELPERS)) {
    if (!capability) continue
    if (new RegExp(`(?:^|[^.\\w])${name}\\(`).test(body)) return capability
  }
  return null
}

/** Calls that resolve who is asking. */
const IDENTITY_CALLS = [
  'requirePrincipal(',
  'resolvePrincipal(',
  'requireSessionPrincipal(',
  'principalRefusal(',
  // The social family's door and its wrappers: `bindCaller` resolves the caller and compares a
  // claimed handle to it, `callerAlias` and `withSessionAlias` go through it. None reads the key's
  // scopes, and a body check is not a key bound, so the route is identity-only rather than
  // unmeasured.
  'bindCaller(',
  'callerAlias(',
  'withSessionAlias(',
  // The exam family's door: `examRequest` resolves the caller and the workspace from it.
  'examRequest(',
  // Resolves the principal and asks whether it holds the course-staff capability: the caller's
  // role, not the key's scopes.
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

/** Split a handler module into its exported method bodies. */
function methodBlocks(source) {
  const bodies = exportedBodies(source)
  const blocks = new Map()
  for (const method of METHODS) if (bodies.has(method)) blocks.set(method, bodies.get(method))
  return blocks
}

/**
 * Every helper that bounds a key, and what the check inside it actually asks.
 *
 * The list is keyed by name because that is how a call site is found, but the answer comes from the
 * helper's body and from the argument the call site hands it, never from what the name sounds like.
 * `requireKeyHolds` is the case that proved the point: it reads as a scope check, and was classified
 * as one, while its body (`apps/web/src/lib/auth.ts:175`) returns for a session and calls
 * `hasCapability(principal, capability)` for a key. Every route that gates through it is a named
 * capability check, and the table said `scopes:requireKeyHolds` for all of them.
 *
 * `capability` says where the name is: a zero-based argument position at the call site, or the
 * literal the helper asks for whatever it is handed. A helper that bounds a key without naming one
 * capability gives its `kind` instead, and the reason is in the comment above it.
 */
export const KEY_CHECKS = [
  // `requireKeyHolds(principal, capability)` - auth.ts:175, `hasCapability` for a key.
  { name: 'requireKeyHolds', capability: 1 },
  // `requireKeyCapability(principal, need, operation)` - pages/route.ts:234. Private to that module,
  // so it is only ever reached inside a helper's body; kept so the body read stays honest.
  { name: 'requireKeyCapability', capability: 1 },
  // `requireWorkspaceWriteSeat(principal, workspaceId)` - pages/route.ts:272 asks
  // `requireKeyCapability(principal, 'content.edit', 'write')` before it reads the seat, so for a key
  // the bound is that one capability, and the seat is what a session is judged by.
  { name: 'requireWorkspaceWriteSeat', capability: 'content.edit' },
  // `resolveBillingWorkspace(principal, namedWorkspaceId, capability = 'billing.view')` -
  // handlers/billing/workspace.ts:34 hands its third argument to `requireKeyHolds`.
  { name: 'resolveBillingWorkspace', capability: 2 },
  // `requireVaultHistoryScope(req, capability, namedWorkspaceId)` - vault/history/_shared.ts:128 asks
  // `requirePrincipal(req, { capability })` and then resolves the caller's seat in the named
  // workspace. The seat is what a session is judged by; for a key the bound is the capability the call
  // site names - `vault.write` on the four mutating methods, `vault.read` on the two reads. Read from
  // the body alone it says `capability:` with no name, because the name is the helper's parameter,
  // which is why the four vault history writes were classified `refuse` while refusing every key.
  { name: 'requireVaultHistoryScope', capability: 1 },
  // `formInScope(req, need)` - handlers/forms/guard.ts hands `need` to `requirePrincipal` and then
  // loads the row in the workspace the request names, so a forms route that calls it is bounded by
  // the capability its call site names. Read from the body alone it says `capability:` with no name,
  // because the name is the helper's parameter.
  { name: 'formInScope', capability: 1 },
  // `formInScopeWithActor(req, need)` - handlers/forms/guard.ts:96, the write side of the same door:
  // `formInScope` answers which form and whether the caller may touch it, and a write also needs the
  // actor the audit row names, so this returns both. `need` is the same trailing capability, handed
  // to `requirePrincipal`, and it is the helper's parameter rather than a literal in the route body,
  // which is why the eight write methods that call it read as `refuse` - a key admitted on identity
  // alone - until this entry existed.
  { name: 'formInScopeWithActor', capability: 1 },
  // `pageScope(req, need)` - pages/route.ts:83 - does read the key's capabilities, through
  // `requirePageAccess` -> `requireKeyCapability`, but the bound is two things at once: the page need
  // the call site names, and a `content.edit` floor the method decides, so a POST needs a key that
  // may write whatever the page asked for. One `capability:<name>` cannot say both, and naming only
  // the need would understate every write route, so it stays a scope read and `bounds` records the
  // pair.
  { name: 'pageScope', kind: 'scopes' },
  // `requirePageAccess(principal, workspaceId, pageId, need, operation)` - pages/route.ts:170, the
  // same pair of a named need and an operation floor as `pageScope`, and the same `bounds` entry.
  { name: 'requirePageAccess', kind: 'scopes' },
  // `requireSessionPrincipal` (api-keys/_session.ts:18) and `requireSessionOnly`
  // (admin/audit/retention/route.ts:40) refuse every key outright. No capability is read because no
  // key gets that far: that is a bound, and it is not a capability the table can name.
  { name: 'requireSessionPrincipal', kind: 'scopes' },
  { name: 'requireSessionOnly', kind: 'scopes' },
  // `requireOwnerPrincipal(req, { capability })` - nearby/access.ts - forwards its options to
  // `requireSessionOnly` first, and only asks for the capability on the session that survives that
  // door. For a key the bound is therefore the refusal and not the capability: a key is turned away
  // before anything about the route's own requirements is read. The entry says that in the word the
  // table already uses for a method that throws for every key, `refuse:key-refused` (#5530), because
  // that is what a key meets here: the refusal, one function below the route. Reading the route body
  // alone could not see it, so the table described a scope check that never happens.
  { name: 'requireOwnerPrincipal', kind: 'refuse', reason: 'key-refused' },
  // Seat and pin checks answer for the key's OWNER or for its workspace pin, and read nothing about
  // its scopes. A seat-only route is not a bound at all, and the table says so instead of counting it
  // as safe.
  { name: 'requireWorkspaceMember', kind: 'seat' },
]

/** How strong a bound is when a body has more than one: a named capability beats a named helper. */
const BOUND_RANK = { refuse: 4, capability: 3, scopes: 2, seat: 1 }

function preferBound(best, next) {
  if (!next) return best
  if (!best) return next
  return (BOUND_RANK[next.kind] ?? 0) > (BOUND_RANK[best.kind] ?? 0) ? next : best
}

/** True when a body calls `name` as a function, not as a method or a constructor. */
function callsHelper(body, name) {
  return new RegExp(`(?:^|[^.\\w])${name}\\(`).test(body)
}

/** Split an argument list at the commas that are not inside a nested call, string or object. */
function splitArguments(text) {
  const args = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    else if (ch === '(' || ch === '[' || ch === '{') depth += 1
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1
    else if (ch === ',' && depth === 0) {
      args.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  const last = text.slice(start).trim()
  if (last !== '') args.push(last)
  return args
}

/** The arguments of every call to `name` in `body`, in source order. */
function allCallArguments(body, name) {
  const calls = []
  const re = new RegExp(`(?:^|[^.\\w])${name}\\(`, 'g')
  let at
  while ((at = re.exec(body))) {
    const open = at.index + at[0].length
    let depth = 1
    let quote = null
    let close = body.length
    for (let i = open; i < body.length; i += 1) {
      const ch = body[i]
      if (quote) {
        if (ch === '\\') i += 1
        else if (ch === quote) quote = null
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') quote = ch
      else if (ch === '(' || ch === '[' || ch === '{') depth += 1
      else if (ch === ')' || ch === ']' || ch === '}') {
        depth -= 1
        if (depth === 0) {
          close = i
          break
        }
      }
    }
    calls.push(splitArguments(body.slice(open, close)))
    re.lastIndex = close + 1
  }
  return calls
}

/** The arguments of the first call to `name` in `body`, or an empty list when it is not called. */
function callArguments(body, name) {
  return allCallArguments(body, name)[0] ?? []
}

/** The capability a quoted argument names, or null when the argument is not a quoted capability. */
function quotedCapability(argument) {
  const literal = /^'([a-z][\w]*(?:\.[\w-]+)+)'$/.exec(argument ?? '')
  return literal ? literal[1] : null
}

/** The methods that cannot write, as `pageOperation` reads them (`pages/route.ts:108`). */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * The two capabilities a page bound is built from, read from the module that judges them.
 *
 * `requireKeyCapability` (`pages/route.ts:234`) does not ask a key for the page need as written: a
 * `LEGACY_KEY_NEED_FLOOR` need is judged as `content.read`, and a write operation adds
 * `KEY_WRITE_CAPABILITY` on top. Both names are read from the source so the table follows the code
 * if either changes, and a name that cannot be read leaves the bounds entry unnamed rather than
 * guessing `content.edit`.
 */
function pageBoundFloor(root) {
  const file = join(root, 'apps/web/src/server/handlers/pages/route.ts')
  // A tree without the pages handler is a fixture the generator's own tests build under /tmp. There is
  // no floor to read there, so the bound stays unnamed instead of the build dying with ENOENT before it
  // can report the route it was asked about.
  const source = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const write = /const\s+KEY_WRITE_CAPABILITY[^=]*=\s*'([a-z][\w]*(?:\.[\w-]+)+)'/.exec(source)
  const legacy = /const\s+LEGACY_KEY_NEED_FLOOR[^=]*=\s*new Set<[^>]*>\(\[([\s\S]*?)\]\)/.exec(
    source,
  )
  return {
    write: write ? write[1] : null,
    legacy: new Set(
      [...(legacy ? legacy[1] : '').matchAll(/'([a-z][\w]*(?:\.[\w-]+)+)'/g)].map((m) => m[1]),
    ),
  }
}

/** The capabilities a key must hold for one page need on one operation, in the order the code asks. */
function pageKeyNeeds(need, operation, floor) {
  if (!need) return null
  if (operation === 'write' && !floor.write) return null
  const asked = [floor.legacy.has(need) ? 'content.read' : need]
  if (operation === 'write') asked.push(floor.write)
  return [...new Set(asked)]
}

/**
 * What a method's page bound asks a key for, or null when the method calls no page bound.
 *
 * The need is the second argument of the call, and only a quoted literal counts: `/api/vault/runs/
 * [id]` picks between `settings.workspace` and `content.delete` with a ternary, so that method
 * records `need: null` and no `keyNeeds` rather than a name this file cannot read. A method whose
 * calls name two different needs is the same case.
 */
function pageBoundOf(body, method, floor) {
  const calls = allCallArguments(body, 'pageScope')
  if (calls.length === 0) return null
  const needs = new Set()
  let readable = true
  for (const args of calls) {
    const need = quotedCapability(args[1])
    if (!need) readable = false
    else needs.add(need)
  }
  const need = readable && needs.size === 1 ? [...needs][0] : null
  const operation = SAFE_METHODS.has(method) ? 'read' : 'write'
  return { need, write: operation === 'write', keyNeeds: pageKeyNeeds(need, operation, floor) }
}

/** The quoted default a helper's own signature gives the argument at `index`, if it has one. */
function defaultArgument(helperBody, index) {
  const signature = /^[\s\S]*?\(([^)]*)\)/.exec(helperBody)
  if (!signature) return null
  const parameter = splitArguments(signature[1])[index]
  if (!parameter) return null
  const eq = parameter.indexOf('=')
  return eq === -1 ? null : quotedCapability(parameter.slice(eq + 1).trim())
}

/** The file a module specifier names, resolved the way the app resolves it. */
function moduleFileFor(root, from, specifier) {
  let base = null
  if (specifier.startsWith('@/')) base = join(root, 'apps/web/src', specifier.slice(2))
  else if (specifier.startsWith('@learning-hub/')) {
    const parts = specifier.slice('@learning-hub/'.length).split('/')
    base = join(root, 'packages', parts[0], 'src', ...parts.slice(1))
  } else if (specifier.startsWith('.')) base = resolve(dirname(from), specifier)
  if (!base) return null
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {
      // try the next shape
    }
  }
  return null
}

/** The module a name is imported from in the file `where.from`, or null. */
function importedModule(where, name) {
  if (!where.from) return null
  const re = /import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g
  let m
  while ((m = re.exec(readFileSync(where.from, 'utf8')))) {
    const names = m[1].split(',').map((n) =>
      n
        .trim()
        .split(/\s+as\s+/)
        .pop(),
    )
    if (!names.includes(name)) continue
    return moduleFileFor(where.root, where.from, m[2])
  }
  return null
}

/**
 * The capability a constant argument names, when the call site hands one over instead of writing it.
 *
 * `requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)` is a capability check with a name, and
 * the name is one `const` and one table row away: `COURSE_STAFF_CAPABILITY` is
 * `ROUTE_CAPABILITIES.coursesStaff` (`server/curriculum-identity.ts:21`), which is `'courses.staff'`
 * (`packages/core/src/workspace/capabilities.ts:162`). An import hop, one `const NAME = ...`, and one
 * `OBJ.prop` into the module that defines `OBJ` cover every capability constant the app passes today;
 * anything longer than that reads as `capability` with no name rather than as a guess.
 */
function constantCapability(where, expression, depth = 0) {
  const text = (expression ?? '').trim()
  const literal = quotedCapability(text)
  if (literal) return literal
  if (depth > 3 || !where.from) return null
  const plain = /^([A-Za-z_$][\w$]*)$/.exec(text)
  if (plain) {
    // Declared here (`const COURSE_STAFF_CAPABILITY = ROUTE_CAPABILITIES.coursesStaff`) or imported
    // from the module that declares it: `classroom.ts` imports the name and never restates it.
    const declared = new RegExp(
      `(?:^|\\n)[ \\t]*(?:export\\s+)?const\\s+${plain[1]}\\s*=\\s*([^\\n;]+)`,
    ).exec(readFileSync(where.from, 'utf8'))
    if (declared) return constantCapability(where, declared[1], depth + 1)
    const module = importedModule(where, plain[1])
    return module
      ? constantCapability({ root: where.root, from: module }, plain[1], depth + 1)
      : null
  }
  const member = /^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/.exec(text)
  if (!member) return null
  const module = importedModule(where, member[1])
  if (!module) return null
  const row = new RegExp(
    `(?:^|\\n)[ \\t]*${member[2]}\\s*:\\s*'([a-z][\\w]*(?:\\.[\\w-]+)+)'`,
  ).exec(readFileSync(module, 'utf8'))
  return row ? row[1] : null
}

/**
 * What one key-check helper does to a key when it is called with `args`, or null when this call site
 * does not settle it. `where` carries where the call is written and where the helper is defined,
 * because a capability can be a literal, a constant, or the helper's own default.
 */
function checkVerdict(check, args, where = {}) {
  if (check.kind) return { kind: check.kind, reason: check.name }
  if (typeof check.capability !== 'number')
    return { kind: 'capability', capability: check.capability }
  const argument = args[check.capability]
  const named = quotedCapability(argument) ?? constantCapability(where, argument)
  if (named) return { kind: 'capability', capability: named }
  // The call site left the argument out, so the helper's own signature decides:
  // `resolveBillingWorkspace` defaults it to `billing.view`. Only a caller holding the helper's body
  // can read that.
  if (args.length <= check.capability) {
    const fallback = where.helperBody ? defaultArgument(where.helperBody, check.capability) : null
    return fallback ? { kind: 'capability', capability: fallback } : null
  }
  // An argument is passed, but as something this file cannot read: a variable, or a call. It says
  // `capability` and no name, rather than falling back to the helper's name.
  return { kind: 'capability', capability: null }
}

/** The comparison a body makes against the credential itself. */
const API_KEY_TEST = "via === 'api_key'"

/** The top-level `&&` conjuncts of a condition, each trimmed. */
function conjuncts(condition) {
  const parts = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < condition.length; i += 1) {
    const ch = condition[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    else if (ch === '(' || ch === '[' || ch === '{') depth += 1
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1
    else if (ch === '&' && condition[i + 1] === '&' && depth === 0) {
      parts.push(condition.slice(start, i))
      start = i + 2
      i += 1
    }
  }
  parts.push(condition.slice(start))
  return parts.map((part) => part.trim()).filter(Boolean)
}

/**
 * True when a condition tests nothing but the credential: one conjunct, and it is the
 * `via === 'api_key'` comparison.
 *
 * A pin check adds the workspace comparison and a capability check adds `hasCapability`, so neither
 * reads as this. That is the difference the substring test could not see.
 */
function credentialOnly(condition) {
  const parts = conjuncts(condition)
  if (parts.length !== 1) return false
  const one = parts[0].replace(/^\(+/, '').replace(/\)+$/, '').trim()
  return one === `principal.${API_KEY_TEST}` || one === API_KEY_TEST
}

/** The statement that starts at `from`: a braced block, or everything up to its closing semicolon. */
function statementAfter(body, from) {
  let i = from
  while (i < body.length && /\s/.test(body[i])) i += 1
  const braced = body[i] === '{'
  let depth = 0
  let quote = null
  for (; i < body.length; i += 1) {
    const ch = body[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    else if (ch === '(' || ch === '[' || ch === '{') depth += 1
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth -= 1
      if (braced && depth === 0) return body.slice(from, i + 1)
    } else if (ch === ';' && depth === 0) return body.slice(from, i + 1)
  }
  return body.slice(from)
}

/**
 * Every `if` in the body whose condition tests the credential, with that condition and the statement
 * it guards.
 *
 * This replaces a substring test, which cannot tell a refusal from a read: a body that throws for
 * every key matched the same `includes` as a pin check, and eleven handlers that refuse every key
 * were recorded as `seat:key-pin-check` - an admission, which is the opposite of what they do.
 */
function apiKeyTests(body) {
  const tests = []
  let from = 0
  for (;;) {
    const at = body.indexOf(API_KEY_TEST, from)
    if (at === -1) break
    from = at + API_KEY_TEST.length
    const open = body.lastIndexOf('if (', at)
    if (open === -1) continue
    let depth = 1
    let quote = null
    let i = open + 4
    for (; i < body.length; i += 1) {
      const ch = body[i]
      if (quote) {
        if (ch === '\\') i += 1
        else if (ch === quote) quote = null
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') quote = ch
      else if (ch === '(') depth += 1
      else if (ch === ')') {
        depth -= 1
        if (depth === 0) break
      }
    }
    tests.push({
      condition: body.slice(open + 4, i).trim(),
      consequent: statementAfter(body, i + 1),
    })
  }
  return tests
}

/**
 * True when the body refuses every key outright: the test guards a throw and the condition asks
 * nothing beyond the credential.
 *
 * A refusal is a bound, and the strongest one in the table, so it is recorded as `refuse` rather
 * than as a seat check that admitted the key. `capability_missing` and `session_required` are the
 * answers a handler writes for one, and neither is a capability read: no capability satisfies them.
 */
function refusesEveryKey(body) {
  return apiKeyTests(body).some(
    (test) => credentialOnly(test.condition) && /^\s*\{?\s*throw\b/.test(test.consequent),
  )
}

/**
 * What a body does with a key: a capability it names, 'scopes' when a helper bounds the key without
 * naming one, 'seat' when it only checks a seat or the workspace pin, null when it does neither.
 *
 * The difference between scopes and seat is the whole finding: a seat check answers for the key's
 * OWNER, so a key inherits everything its owner may do and its scopes bound nothing. A seat-only
 * route is therefore not a bound at all, and the generated table says so instead of counting it as
 * safe.
 */
function keyBoundReason(body, where = {}) {
  // A refusal of every key is read before anything else: the body throws for a key, so it reads no
  // capability and no seat, and no later rule may record it as an admission.
  if (refusesEveryKey(body)) return { kind: 'refuse', reason: 'key-refused' }
  // A capability the body names itself is the strongest statement the table can make, so it is read
  // before any helper that bounds the key without naming what it asks for.
  for (const check of KEY_CHECKS) {
    if (!check.capability) continue
    if (!callsHelper(body, check.name)) continue
    const verdict = checkVerdict(check, callArguments(body, check.name), where)
    if (verdict) return verdict
  }
  // The same check written inline instead of behind a helper: `principal.via === 'api_key' &&
  // !hasCapability(principal, X)`. It reads the key's capability X like any other, so it is a
  // capability check and not the scope read this rule used to report.
  const tests = apiKeyTests(body)
  const guarded = tests.find((test) => test.condition.includes('hasCapability('))
  // A body can also ask for the capability in its own statement just after the pin check, as
  // `admin/audit` does (`if (principal.via === 'api_key' && ...) throw`, then
  // `if (!hasCapability(principal, 'audit.read')) throw`). The call is still the route's bound, so a
  // body that tests the credential and calls `hasCapability` reads as that capability; only the
  // argument is taken from the guarded condition when there is one, because that is the call the
  // credential test itself makes.
  const inline = guarded
    ? guarded.condition
    : tests.length > 0 && body.includes('hasCapability(')
      ? body
      : null
  if (inline) {
    const argument = callArguments(inline, 'hasCapability')[1]
    return {
      kind: 'capability',
      capability: quotedCapability(argument) ?? constantCapability(where, argument),
    }
  }
  for (const kind of ['refuse', 'scopes', 'seat']) {
    for (const check of KEY_CHECKS) {
      if (check.kind !== kind) continue
      // A check can name the reason its own way: a refusal is the table's word `key-refused`, not
      // the helper's name, because what a key meets there is the refusal and not a scope read.
      if (callsHelper(body, check.name)) return { kind, reason: check.reason ?? check.name }
    }
  }
  // Anything left that tests the credential is a pin check: the condition compares the key's own
  // workspace with the one the request names, so a key inside its pin passes and the seat decides.
  if (tests.length > 0) {
    // `withRoute`'s end-of-request backstop is not this route's bound. A key that reaches the end of
    // a route with nothing reading its scopes is refused there, so the wrapper reads as a refusal
    // and the route is still classified by what its own body does (the share routes that resolve an
    // identity only to answer a token are `public` by design, not seat-only).
    if (body.includes('key_route_ungated')) return null
    return { kind: 'seat', reason: 'key-pin-check' }
  }
  return null
}

/** The policy string for one bound. */
function verdictOf(bound) {
  // A bound with no reason of its own is the plain kind: `refuse` is what the table says when a body
  // resolves an identity and nothing reads the key's scopes, and a helper that does that adds no
  // reason a reader could check.
  if (bound.kind !== 'capability')
    return bound.reason ? `${bound.kind}:${bound.reason}` : bound.kind
  return bound.capability ? `capability:${bound.capability}` : 'capability'
}

/**
 * What calling `name` from `body` does to a key, given the module that defines it. A helper the table
 * knows is read at the call site, because that is where the capability name is written
 * (`resolveBillingWorkspace(principal, id, 'billing.manage')`); one it does not know is read from its
 * own body, one level deep, because that is where the bound is
 * (`requireWorkspaceOwner` -> `requireKeyHolds(principal, 'audit.read')`).
 */
function boundOf(body, name, helperBody, where = {}) {
  const check = KEY_CHECKS.find((entry) => entry.name === name)
  if (check) {
    const from = where.callFrom
    return checkVerdict(check, callArguments(body, name), { root: where.root, from, helperBody })
  }
  const inner = keyBoundReason(helperBody, { root: where.root, from: where.defineIn })
  if (!inner) {
    // A helper that names the capability in its OWN body, as `requirePrincipal(req, { capability })`
    // does: `keyBoundReason` reads the checks a body calls by name and does not know that shape, so
    // the capability collector is asked here at the same one hop from the handler the import path
    // gets (`depth` 1, which reads this body and follows nothing further). Before this a route that
    // split its gate into a helper in its own file - `readScope`/`writeScope` in `terms/route.ts` -
    // measured `refuse` while it named the capability one line away (#7408).
    const own = capabilityBoundsInOrder(helperBody, where.root, where.defineIn, 1)
    const namedOwn = own.find((verdict) => verdict.startsWith('capability:'))
    if (namedOwn) return { kind: 'capability', capability: namedOwn.slice('capability:'.length) }
    if (own.includes('capability')) return { kind: 'capability', capability: null }
    // A helper that hands the capability to a door of its own: `staffActor` calls
    // `courseActor(req, 'courses.staff')` and `ownBank` calls it too, so the capability is named one
    // level below the wrapper the route calls. Reading only the wrapper's own body made those routes
    // `unrecognised` while their handlers refused for want of that capability (#7044's sweep).
    const named = capabilityNamedByCall(helperBody)
    if (named) return { kind: 'capability', capability: named }
    // A helper that resolves an identity and reads nothing else bounds the key no further than the
    // same call written inline would, which is `refuse`. `workspaceOf` in the billing handler and
    // `courseDeleteResponse` in the curriculum one are this shape.
    if (IDENTITY_CALLS.some((call) => helperBody.includes(call)))
      return { kind: 'refuse', reason: null }
    return null
  }
  // A wrapper that reaches a capability check is a capability line. One that reaches a scope read or
  // a seat check keeps the wrapper's own name, because that is the call the route itself makes.
  return inner.kind === 'capability' ? inner : { kind: inner.kind, reason: name }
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

/** The helper the method calls that bounds the key, looking one import deep. */
function helperBounds(root, handlerFile, body) {
  let best = null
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
    if (!helperBody) continue
    best = preferBound(
      best,
      boundOf(body, name, helperBody, { root, callFrom: handlerFile, defineIn: module }),
    )
  }
  return best
}

/** True when a helper defined in the same file as the handler bounds the key. */
function sameFileBounds(handlerFile, body, root) {
  let best = null
  const bodies = exportedBodies(readFileSync(handlerFile, 'utf8'))
  for (const [name, helperBody] of bodies) {
    if (METHODS.includes(name) || IDENTITY_NAMES.has(name)) continue
    if (!callsHelper(body, name)) continue
    best = preferBound(
      best,
      boundOf(body, name, helperBody, { root, callFrom: handlerFile, defineIn: handlerFile }),
    )
  }
  return best
}

/**
 * Every capability a body requires, in the order the body asks them, one entry per distinct bound.
 *
 * A handler can gate the same request more than once and the second gate is not decoration:
 * `courseActor(req, 'content.read')` admits the caller, and `classroomStaff` then holds them to
 * `courses.staff` - a capability it never names at the call site, because it asks
 * `requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)` in its own body. Recording only the
 * first gate says the route needs less than it does.
 *
 * The bounds are collected from every place a body can name one: `requirePrincipal` with a
 * capability, a helper that takes the capability as an argument (`CAPABILITY_CALLS`), the inline
 * `hasCapability` behind the api-key test, a helper that holds a capability itself (`KEY_CHECKS`),
 * and a helper one import deep, read from its own body. Each is kept with the offset of the call
 * that names it, so the list comes back in the order the handler reads rather than the order this
 * file happens to look. Identical bounds collapse to the first, because a route that asks for the
 * same capability twice requires it once.
 *
 * Only capability bounds are collected here. A page bound or a seat check is a weaker and different
 * kind of statement, and a body that names no capability is still classified by those rules exactly
 * as before, so no row changes shape for them.
 */
export function capabilityBoundsInOrder(body, root, handlerFile, depth = 0) {
  const found = []
  // A helper's own declaration is not a call to it: `function sourceFor(principal, id, need =
  // 'content.read')` would otherwise read as a call passing `content.read`, which is the signature's
  // default rather than a capability this body requires.
  const isDeclaration = (at) =>
    /(?:^|\n)[ \t]*(?:export\s+)?(?:async\s+)?function\s+$/.test(
      // The match starts at the separator before the name, so include it.
      body.slice(Math.max(0, at - 60), at + 1),
    )
  // Only a bound with a name is collected. An unnamed `capability` says a capability is read but not
  // which one, and a list of those cannot be compared with anything; the fallback below still
  // answers `capability` for a body whose only bound is unnamed.
  const add = (at, verdict) => {
    if (verdict && verdict !== 'capability') found.push({ at, verdict })
  }

  for (const call of body.matchAll(/requirePrincipal\([\s\S]*?\)/g)) {
    const named = /capability:\s*'([^']+)'/.exec(call[0])?.[1]
    if (named) add(call.index, `capability:${named}`)
    else if (call[0].includes('capability:')) add(call.index, 'capability')
  }

  for (const name of CAPABILITY_CALLS) {
    const re = new RegExp(`(?:^|[^.\\w])${name}\\(([^)]*)\\)`, 'g')
    for (const call of body.matchAll(re)) {
      if (isDeclaration(call.index)) continue
      const quoted = [...call[1].matchAll(/'([a-z][\w]*(?:\.[\w]+)+)'/g)].map((m) => m[1])
      add(call.index, quoted.length > 0 ? `capability:${quoted[quoted.length - 1]}` : 'capability')
    }
  }

  for (const [name, capability] of Object.entries(AUTHORITY_HELPERS)) {
    if (!capability) continue
    const re = new RegExp(`(?:^|[^.\\w])${name}\\(`, 'g')
    for (const call of body.matchAll(re)) {
      if (isDeclaration(call.index)) continue
      add(call.index, `capability:${capability}`)
    }
  }

  if (body.includes("via === 'api_key'") && body.includes('hasCapability(')) {
    const argument = callArguments(body, 'hasCapability')[1]
    const named =
      quotedCapability(argument) ?? constantCapability({ root, from: handlerFile }, argument)
    add(body.indexOf('hasCapability('), named ? `capability:${named}` : 'capability')
  }

  for (const check of KEY_CHECKS) {
    if (!check.capability) continue
    const re = new RegExp(`(?:^|[^.\\w])${check.name}\\(`, 'g')
    let at
    while ((at = re.exec(body))) {
      if (isDeclaration(at.index)) continue
      const verdict = checkVerdict(check, allCallArguments(body, check.name)[0] ?? [], {
        root,
        from: handlerFile,
      })
      if (verdict) add(at.index, verdictOf(verdict))
    }
  }

  // One import deep: a helper that holds a capability itself names it in its own body, not at the
  // call site. `classroomStaff` is that helper for the course routes.
  if (handlerFile && depth < 1) {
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
    const follow = (name, module, helperBody) => {
      const re = new RegExp(`(?:^|[^.\\w])${name}\\(`, 'g')
      let at
      while ((at = re.exec(body))) {
        if (isDeclaration(at.index)) continue
        for (const verdict of capabilityBoundsInOrder(helperBody, root, module, depth + 1)) {
          add(at.index, verdict)
        }
      }
    }
    for (const name of imported) {
      if (IDENTITY_NAMES.has(name)) continue
      if (!callsHelper(body, name)) continue
      const module = definingModule(root, handlerFile, name)
      if (!module) continue
      const helperBody = exportedBodies(readFileSync(module, 'utf8')).get(name)
      if (!helperBody) continue
      follow(name, module, helperBody)
    }
    for (const [name, helperBody] of exportedBodies(source)) {
      if (METHODS.includes(name) || IDENTITY_NAMES.has(name)) continue
      if (!callsHelper(body, name)) continue
      follow(name, handlerFile, helperBody)
    }
  }

  const seen = new Set()
  return found
    .sort((a, b) => a.at - b.at)
    .map((entry) => entry.verdict)
    .filter((verdict) => {
      if (seen.has(verdict)) return false
      seen.add(verdict)
      return true
    })
}

/**
 * The bounds a row names, whichever shape the row is in.
 *
 * A row is a string when its method requires one bound, and an array when it requires more than one,
 * in the order the handler asks them. Every reader of the table - the tests, the ratchet - goes
 * through this instead of branching on the shape.
 */
export function rowBounds(value) {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

/** The policy one method's body declares. */
export function policyOfBody(body, root = defaultRoot, handlerFile = null) {
  const base = singleBoundOf(body, root, handlerFile)
  // A row widens only where the body requires a second capability the base line does not name.
  // Every other row keeps the single answer it had, so the table changes shape in as few places as
  // the code allows: a page bound or a seat check is a different kind of statement and is not
  // merged with a capability here.
  if (typeof base === 'string' && base.startsWith('capability:')) {
    const extra = capabilityBoundsInOrder(body, root, handlerFile).filter(
      (verdict) => verdict !== base,
    )
    if (extra.length > 0) return [base, ...extra]
  }
  return base
}

/** The one bound a method's body names, by the rules the table has always used. */
function singleBoundOf(body, root, handlerFile) {
  if (body === undefined) return 'unrecognised'
  const calls = body.match(/requirePrincipal\([\s\S]*?\)/g) ?? []
  const capability = calls.map((call) => /capability:\s*'([^']+)'/.exec(call)?.[1]).find(Boolean)
  if (capability) return `capability:${capability}`
  if (calls.some((call) => call.includes('capability:'))) return 'capability'
  const named = capabilityNamedByCall(body)
  if (named) return `capability:${named}`
  const direct = keyBoundReason(body, { root, from: handlerFile })
  if (direct) return verdictOf(direct)
  if (handlerFile) {
    const helper = helperBounds(root, handlerFile, body) ?? sameFileBounds(handlerFile, body, root)
    if (helper) return verdictOf(helper)
  }
  if (IDENTITY_CALLS.some((call) => body.includes(call))) return 'refuse'
  return 'unrecognised'
}

/** The handler module an app route re-exports, resolved to a file, or null. */
function handlerFileFor(root, appRoute) {
  const source = readFileSync(appRoute, 'utf8')
  const m = /from\s+'@\/server\/handlers\/([^']+)'/.exec(source)
  const rel = /export\s*\{[^}]*\}\s*from\s+'(\.{1,2}\/[^']+)'/.exec(source)
  const base = m
    ? join(root, 'apps/web/src/server/handlers', m[1])
    : rel
      ? resolve(dirname(appRoute), rel[1])
      : null
  if (!base) return null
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
 * The routes `@learning-hub/core` already declares public, read from `permissions/guard.ts`.
 *
 * Read as text because this file runs under plain node and that module is TypeScript. It is the
 * authority the seed map below answers to: a route is not public because it was seeded here, it is
 * public because `PUBLIC_ROUTES` says so and this table agrees about the method.
 */
function publicRoutesInCore(root) {
  const file = join(root, 'packages/core/src/permissions/guard.ts')
  // A root without core is a fake tree the generator's own tests build (`key-route-policy-reexport`
  // writes one under /tmp). There is no list to answer to there, so the seed is not checked against
  // one - the real tree always has the file, and a real tree that lost it fails below.
  if (!existsSync(file)) return null
  const source = readFileSync(file, 'utf8')
  const start = source.indexOf('export const PUBLIC_ROUTES')
  const end = start === -1 ? -1 : source.indexOf('\n}', start)
  if (start === -1 || end === -1) {
    throw new Error(`gen-key-route-policy: cannot read PUBLIC_ROUTES in ${file}`)
  }
  const block = source.slice(start, end)
  const keys = [...block.matchAll(/^ {2}'([^']+)':/gm)].map((m) => ({
    path: m[1],
    at: m.index,
  }))
  if (keys.length === 0) {
    throw new Error(`gen-key-route-policy: PUBLIC_ROUTES in ${file} parsed to no routes`)
  }
  // The sentence is the reason, and it is what a stale or conflicting claim quotes back at the reader.
  // Each entry is one string literal, sometimes on the line after the key; a value split over several
  // literals is joined rather than half-read.
  const sentences = new Map()
  keys.forEach(({ path, at }, index) => {
    const until = index + 1 < keys.length ? keys[index + 1].at : block.length
    const segment = block.slice(at + path.length + 4, until)
    const literals = [...segment.matchAll(/(["'])((?:\\.|(?!\1)[\s\S])*)\1/g)].map((m) => m[2])
    if (literals.length === 0) {
      throw new Error(
        `gen-key-route-policy: no sentence for PUBLIC_ROUTES entry ${path} in ${file}`,
      )
    }
    sentences.set(path, literals.join('').replace(/^PUBLIC_BY_DESIGN:\s*/, ''))
  })
  return sentences
}

/**
 * Build the policy for every app route under `apps/web/app`.
 *
 * A route whose handler cannot be resolved is classified `refuse` rather than skipped: a route the
 * generator cannot read is a route it cannot vouch for, and a key must not reach it by default.
 */
export function buildKeyRoutePolicy(root = defaultRoot) {
  const appRoutes = walk(join(root, 'apps/web/app')).sort()
  const declaredPublic = publicRoutesInCore(root)
  const pageFloor = pageBoundFloor(root)
  const routes = {}
  const bounds = {}
  const counts = {
    routes: 0,
    methods: 0,
    refuse: 0,
    public: 0,
    scopes: 0,
    seat: 0,
    capability: 0,
    unrecognised: 0,
  }
  const unresolved = []
  const unreadable = []
  for (const appRoute of appRoutes) {
    const path = pathFor(root, appRoute)
    const shim = readFileSync(appRoute, 'utf8')
    const exported = METHODS.filter((method) =>
      new RegExp(`\\b${method}\\b`).test(shim.split('export const runtime')[0]),
    )
    // A route with no `@/server/handlers` re-export is read from its own body: several routes are
    // their own handler (`app/offline`, `app/capture/share-target`), and classifying them `refuse`
    // said a key could reach them when nothing in them reads a key at all.
    //
    // A re-export chain is followed to the module that defines the method: `app/api/courses/[id]`
    // re-exports `handlers/courses/[id]`, which re-exports `handlers/curriculum/courses/[id]`, and
    // the capability is named in the last one. What cannot be read at the end of the chain is
    // collected and fails the build, rather than being written as an answer.
    const needed = exported.length > 0 ? exported : METHODS
    let file = appRoute
    let blocks = methodBlocks(readFileSync(file, 'utf8'))
    let hops = 0
    while (needed.every((method) => !blocks.has(method)) && hops < 5) {
      const next = handlerFileFor(root, file)
      if (!next || next === file) break
      file = next
      blocks = methodBlocks(readFileSync(file, 'utf8'))
      hops += 1
    }
    const handler = file === appRoute ? null : file
    if (!handler) unresolved.push(path)
    const policy = {}
    for (const method of needed) {
      const body = blocks.get(method)
      if (body === undefined) {
        unreadable.push(`${path} ${method}`)
        continue
      }
      const verdict = publicByDesign(
        method,
        path,
        policyOfBody(body, root, handler),
        declaredPublic,
      )
      policy[method] = verdict
      // A row that names more than one bound counts once for each: the counts say how many bounds
      // the table names, and a method requiring two names two.
      for (const one of rowBounds(verdict)) counts[one.split(':')[0]] += 1
      counts.methods += 1
      const bound = handler ? pageBoundOf(blocks.get(method), method, pageFloor) : null
      if (bound) bounds[`${method} ${path}`] = bound
    }
    routes[path] = policy
    counts.routes += 1
  }
  // Every claim the table makes about being public, and every method it leaves unreadable, is a claim
  // this build has to be able to check in both directions.
  const staleSeeds = []
  for (const [key, why] of PUBLIC_NOT_IN_CORE) {
    const space = key.indexOf(' ')
    const method = key.slice(0, space)
    const path = key.slice(space + 1)
    const read = routes[path]?.[method]
    if (read !== 'public') {
      staleSeeds.push(
        `${key} is seeded public (${why}), but the table reads ${read ?? 'no such route'}`,
      )
    }
    if (declaredPublic?.has(path.replace(/^\//, ''))) {
      staleSeeds.push(
        `${key} is seeded public here, but PUBLIC_ROUTES in packages/core/src/permissions/guard.ts lists it too, so the entry duplicates the authority and should go`,
      )
    }
  }
  // The other direction: a `public` the table cannot point at an authority for.
  for (const [path, methods] of Object.entries(routes)) {
    for (const [method, read] of Object.entries(methods)) {
      if (read !== 'public') continue
      const key = `${method} ${path}`
      if (declaredPublic?.has(path.replace(/^\//, '')) || PUBLIC_NOT_IN_CORE.has(key)) continue
      staleSeeds.push(
        `${key} reads public, but PUBLIC_ROUTES in packages/core/src/permissions/guard.ts does not list ${path} and PUBLIC_NOT_IN_CORE has no entry for it`,
      )
    }
  }
  // An `unrecognised` the file cannot explain is the table saying nobody looked.
  const unexplained = []
  for (const [path, methods] of Object.entries(routes)) {
    for (const [method, read] of Object.entries(methods)) {
      if (read !== 'unrecognised') continue
      const key = `${method} ${path}`
      if (NOT_EXPRESSIBLE.has(key)) continue
      unexplained.push(key)
    }
  }
  for (const [key, why] of NOT_EXPRESSIBLE) {
    const space = key.indexOf(' ')
    const method = key.slice(0, space)
    const path = key.slice(space + 1)
    const read = routes[path]?.[method]
    if (read === 'unrecognised') continue
    staleSeeds.push(
      `${key} is recorded as not expressible (${why}), but the table now reads ${read ?? 'no such route'}: the file can read it now, so the entry should go`,
    )
  }
  // Core calls it public and the handler bounds it. Either the handler started gating a public route
  // or the bound answers a conditional question, and the second kind has to be named above.
  const conflicts = []
  // `declaredPublic` is a Map, so iterate its keys: `for...of` over the Map itself yields [path, sentence]
  // pairs, which matched no route and made this loop report zero whatever the table said.
  for (const path of declaredPublic?.keys() ?? []) {
    for (const [method, read] of Object.entries(routes[`/${path}`] ?? {})) {
      if (read === 'public') continue
      const key = `${method} /${path}`
      conflicts.push(
        `${key} is public by design in core ("${declaredPublic.get(path)}"), but the handler reads ${read}${CONDITIONAL_ON_PUBLIC.has(key) ? '' : ' and CONDITIONAL_ON_PUBLIC does not name it'}`,
      )
    }
  }
  return { routes, counts, bounds, unresolved, unreadable, staleSeeds, unexplained, conflicts }
}

/** Order-insensitive stringify, so a comparison is about the content and not about key order. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const known = new Set(['--write', '--check'])
  const unknown = args.filter((arg) => !known.has(arg))
  if (unknown.length > 0) {
    console.error(
      `gen-key-route-policy: unknown flag ${unknown.join(' ')}. This script knows --write and --check, and nothing else: it used to ignore the rest and exit 0, so a "policy check rc=0" line could be a report about a flag nobody implemented.`,
    )
    process.exit(2)
  }
  const write = args.includes('--write')
  const check = args.includes('--check')
  if (write && check) {
    console.error('gen-key-route-policy: --write and --check are different jobs; ask for one.')
    process.exit(2)
  }
  const { routes, counts, bounds, unresolved, unreadable, staleSeeds, unexplained, conflicts } =
    buildKeyRoutePolicy()
  if (staleSeeds.length > 0) {
    console.error(
      `gen-key-route-policy: ${staleSeeds.length} by-design claim(s) no longer match the code, so the table will not say \`public\` on their word:\n  ${staleSeeds.join('\n  ')}`,
    )
    process.exit(1)
  }
  if (conflicts.length > 0) {
    console.error(
      `gen-key-route-policy: ${conflicts.length} route-method(s) core declares public that the code bounds, so the table will not call them public on core's word:\n  ${conflicts.join('\n  ')}`,
    )
    process.exit(1)
  }
  if (unexplained.length > 0) {
    console.error(
      `gen-key-route-policy: ${unexplained.length} route-method(s) read \`unrecognised\` with no sentence in NOT_EXPRESSIBLE, so the table would be saying nobody looked:\n  ${unexplained.join('\n  ')}`,
    )
    process.exit(1)
  }
  if (unreadable.length > 0) {
    console.error(
      `gen-key-route-policy: ${unreadable.length} route-methods have no body this file can read, so it will not guess a policy for them:\n  ${unreadable.join('\n  ')}`,
    )
    process.exit(1)
  }
  const body = {
    $comment:
      'Generated by scripts/gen-key-route-policy.mjs. Do not edit by hand: run the script with --write.',
    counts,
    bounds,
    routes,
  }
  const out = resolve(defaultRoot, 'apps/web/src/lib/key-route-policy.json')
  if (write) {
    writeFileSync(out, `${JSON.stringify(body, null, 2)}\n`)
    console.log(`wrote ${out}`)
  }
  if (check) {
    let current
    try {
      current = JSON.parse(readFileSync(out, 'utf8'))
    } catch {
      console.error(`gen-key-route-policy: ${out} is missing or not JSON. Run: --write`)
      process.exit(1)
    }
    const same =
      stable(current.counts) === stable(counts) &&
      stable(current.bounds ?? {}) === stable(bounds) &&
      stable(current.routes) === stable(routes)
    if (!same) {
      console.error(
        `gen-key-route-policy: ${out} is not what the handlers say. Run: node scripts/gen-key-route-policy.mjs --write`,
      )
      process.exit(1)
    }
    console.log('gen-key-route-policy: the table matches the handlers')
  }
  console.log(JSON.stringify(counts))
  console.log(
    `public by design in core, not reading public here: ${conflicts.length} ${conflicts.join(' ')}`,
  )
  console.log(`page bounds: ${Object.keys(bounds).length} methods`)
  console.log(`unresolved handlers: ${unresolved.length} ${unresolved.slice(0, 5).join(' ')}`)
  for (const key of ['GET /api/pages', 'POST /api/pages']) {
    console.log(key, JSON.stringify(bounds[key]))
  }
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
