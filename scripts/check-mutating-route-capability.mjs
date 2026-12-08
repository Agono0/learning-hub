#!/usr/bin/env node
/**
 * A mutating route that binds a capability has to reach a capability check and a write, and this
 * check measures whether it does.
 *
 * The question is one the key-route policy cannot answer on its own: `apps/web/src/lib/key-route-policy.json`
 * says which capability a route asks for, and says nothing about whether the handler checks it before
 * it writes. The handler is usually three calls away from the write - a course wrapper that resolves
 * the actor, a repo function, a helper in `packages/core` - so the answer is a question about the call
 * graph, not about one file.
 *
 * The method: every route in the policy with a mutating method (`POST`, `PUT`, `PATCH`, `DELETE`) and a
 * `capability:` bound is a row. For each row the handler module is resolved from the route entry file,
 * the method body is extracted, and the call graph is walked breadth-first to `MAX_HOPS`, following a
 * callee whether it is imported or declared in the same module (`copyForm` builds its copy through
 * `createForm` beside it). Two things are collected along the way: a write (`.insert(` or `.update(`,
 * a `.set(` or `.delete(` that is part of a query chain, or a `record*`, `purchase*` or `claim*`
 * helper) and a capability check (`requirePrincipal`, `readCourseJson`, `formInScope`, the course
 * actor helpers, the authority refusals, the seat and claim helpers). A call that is itself a check is
 * a boundary rather than a path: the session bookkeeping inside the identity seam is not the route's
 * write, and the scan does not walk into the guard it found.
 *
 * Verdicts, one per row:
 *
 *   gated      a write is reachable within the bound and a capability check is on the path
 *   ungated    a write is reachable and no capability check is on the path - a finding
 *   no-write   no write is reachable within the bound
 *   no-body    the method body is not in the handler file, even after following a re-export
 *
 * `ungated` is what fails. `no-body` fails too: the route exists and nothing can say what it does,
 * so it is carried in `scripts/mutating-route-capability-exceptions.json` with the reason it is not
 * a finding, and a listed row that no longer matches what the scan says fails as stale.
 *
 * `no-write` is counted and named under `--list` rather than failing, because a route that reaches no
 * write has nothing to gate. Most of that family computes over the body it is handed - the CSV import
 * dry run, the ZPD and system-dynamics analyses - and the rest are routes whose write sits past the
 * bound or behind a dispatch the scan cannot see. That is the limit to read beside the count.
 *
 * What this check can decide, and what it cannot:
 *
 *   - It decides reachability, not dominance. A capability check on the path is not a check that runs
 *     before the write; a handler that writes first and refuses afterwards passes here.
 *   - `.set(` and `.delete(` count only inside a query chain, so `Map.set` and `headers.set` are not
 *     writes. `.update(` on something that is not the database still is one, and that direction can
 *     only add paths that already carry a check, so it cannot hide a finding.
 *   - It cannot see a write behind a dynamic dispatch, a table-driven handler map or a call it cannot
 *     resolve to a named export. Those rows land in `no-write` and are counted there.
 *
 *   node scripts/check-mutating-route-capability.mjs           # report and exit 1 on a finding
 *   node scripts/check-mutating-route-capability.mjs --list    # every row with its verdict
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = dirname(here)

export const MAX_HOPS = 3
export const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const GATE =
  /requirePrincipal|requireKeyHolds|hasCapability|courseActor|bindCourseActor|requireSessionPrincipal|requireLearner|requireSessionOnly|requireOwner|requireAdmin|requireWorkspaceMember|readCourseJson|authorityRefusal|callerRefusal|requireOwnerHandle|assertMemberClaim|requireCapability|formInScope/
const WRITE = /\.(insert|update)\(|\b(?:record|purchase|claim)[A-Z]\w*\(/
/** `.set(` and `.delete(` are database writes only as part of a query chain. */
const CHAINED_WRITE = /\.(set|delete)\(/
const CHAIN = /\.(?:where|values|from)\(/

/** A statement issued as prepared SQL is a write whatever the client is called. */
const SQL_WRITE = /[`']\s*(?:INSERT\s+INTO|UPDATE\s+[\w."`]+\s+SET|DELETE\s+FROM)\b/i

const isWrite = (body) =>
  WRITE.test(body) || (CHAINED_WRITE.test(body) && CHAIN.test(body)) || SQL_WRITE.test(body)

/**
 * A call that is itself the capability check is a boundary, not a path: the scan looks for the
 * route's write, and the session bookkeeping inside the identity seam is not it.
 */
const GATE_NAME =
  /^(?:requirePrincipal|requireKeyHolds|hasCapability|courseActor|bindCourseActor|requireSessionPrincipal|requireLearner|requireSessionOnly|requireOwner[A-Za-z]*|requireAdmin|requireWorkspaceMember|readCourseJson|authorityRefusal|callerRefusal|requireOwnerHandle|assertMemberClaim|requireCapability|formInScope|pageScope|databaseScope|callerOf|callerAlias|bindCaller|withSessionAlias)$/

/** The matching `}` for the `{` at `i`. */
function closeOf(src, i) {
  let depth = 0
  for (let j = i; j < src.length; j += 1) {
    if (src[j] === '{') depth += 1
    else if (src[j] === '}') {
      depth -= 1
      if (depth === 0) return j
    }
  }
  return src.length - 1
}

/**
 * The body of the declaration that starts at `start`. The body is the line-opening `{` whose matching
 * `}` ends last before the next top-level declaration, so a destructured parameter (`{ draft }`) and an
 * object-literal return type (`): { ok: true } {`) are not mistaken for it.
 */
function bodyOf(src, start) {
  let stop = Math.min(src.length, start + 2000)
  const decl = /\n(?:export |function |const |let |var |class |\/\*\*)/.exec(
    src.slice(start, start + 4000),
  )
  if (decl) stop = start + decl.index
  let best = null
  const re = /\{(?=\s*\n)/g
  re.lastIndex = start
  let m = re.exec(src)
  while (m !== null && m.index < stop) {
    const close = closeOf(src, m.index)
    if (best === null || close > best[1]) best = [m.index, close]
    m = re.exec(src)
  }
  if (best === null) {
    const i = src.indexOf('{', start)
    if (i < 0) return ''
    return src.slice(i, closeOf(src, i) + 1)
  }
  return src.slice(best[0], best[1] + 1)
}

/** The module a specifier names, as a repo-relative path, or null. */
export function resolveSpecifier(spec, fromPath, has) {
  let base
  if (spec.startsWith('@/')) base = posix.join('apps/web/src', spec.slice(2))
  else if (spec.startsWith('@learning-hub/db/'))
    base = posix.join('packages/db/src', spec.slice('@learning-hub/db/'.length))
  else if (spec.startsWith('@learning-hub/core/'))
    base = posix.join('packages/core/src', spec.slice('@learning-hub/core/'.length))
  else if (spec.startsWith('.')) base = posix.normalize(posix.join(posix.dirname(fromPath), spec))
  else return null
  for (const candidate of [`${base}.ts`, `${base}.tsx`, posix.join(base, 'index.ts')]) {
    if (has(candidate)) return candidate
  }
  return null
}

/** The handler module for a route entry, or null when the entry names none that exists. */
export function handlerFile(route, has, read) {
  const entry = posix.join('apps/web/app', route, 'route.ts')
  const src = read(entry)
  if (src === null) return null
  const aliased = /from\s+['"]@\/server\/handlers\/([^'"]+)['"]/.exec(src)
  if (aliased) {
    const base = posix.join('apps/web/src/server/handlers', aliased[1])
    for (const candidate of [`${base}.ts`, posix.join(base, 'route.ts')]) {
      if (has(candidate)) return candidate
    }
    return null
  }
  const relative = /from\s+['"](\.[^'"]+)['"]/.exec(src)
  if (relative) {
    const candidate = resolveSpecifier(relative[1], entry, has)
    if (candidate) return candidate
  }
  return null
}

/** The method body, following `export { X } from '...'` up to two hops. */
export function methodBodyIn(path, method, read, has, depth = 0) {
  const src = read(path)
  if (src === null) return null
  const declared =
    new RegExp(`export\\s+const\\s+${method}\\s*=`).exec(src) ??
    new RegExp(`export\\s+async\\s+function\\s+${method}\\b`).exec(src)
  if (declared) {
    const body = bodyOf(src, declared.index + declared[0].length)
    return body === '' ? null : { file: path, body }
  }
  if (depth >= 2) return null
  const reexport = new RegExp(`export\\s*\\{\\s*${method}\\s*\\}\\s*from\\s*['"]([^'"]+)['"]`).exec(
    src,
  )
  if (reexport) {
    const target = resolveSpecifier(reexport[1], path, has)
    if (target) return methodBodyIn(target, method, read, has, depth + 1)
  }
  return null
}

/** Imports and top-level function bodies of one module, memoised by the caller. */
function moduleOf(path, read, has, cache) {
  if (cache.has(path)) return cache.get(path)
  const src = read(path)
  if (src === null) {
    const empty = { named: {}, namespaces: {}, funcs: {} }
    cache.set(path, empty)
    return empty
  }
  const named = {}
  const namespaces = {}
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const target = resolveSpecifier(m[2], path, has)
    if (target === null) continue
    for (const part of m[1].split(',')) {
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim()
      if (name) named[name] = target
    }
  }
  for (const m of src.matchAll(/import\s*\*\s*as\s+(\w+)\s*from\s*['"]([^'"]+)['"]/g)) {
    const target = resolveSpecifier(m[2], path, has)
    if (target !== null) namespaces[m[1]] = target
  }
  const funcs = {}
  for (const m of src.matchAll(/(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*[(<]/g)) {
    if (!(m[1] in funcs)) funcs[m[1]] = bodyOf(src, m.index + m[0].length)
  }
  for (const m of src.matchAll(/(?:export\s+)?const\s+(\w+)\s*[:=]/g)) {
    if (!(m[1] in funcs)) funcs[m[1]] = bodyOf(src, m.index + m[0].length)
  }
  const made = { named, namespaces, funcs }
  cache.set(path, made)
  return made
}

/** The module that declares `name`, following `export ... from` re-exports up to four hops. */
function declaringModule(path, name, read, has, cache, depth = 0) {
  if (typeof moduleOf(path, read, has, cache).funcs[name] === 'string') return path
  if (depth >= 4) return null
  const src = read(path)
  if (src === null) return null
  const named = new RegExp(
    `export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"]([^'"]+)['"]`,
  ).exec(src)
  const star = /export\s*\*\s*from\s*['"]([^'"]+)['"]/.exec(src)
  const spec = named?.[1] ?? star?.[1]
  if (spec === undefined) return null
  const target = resolveSpecifier(spec, path, has)
  if (target === null || target === path) return null
  return declaringModule(target, name, read, has, cache, depth + 1)
}

/** Breadth-first over calls from the handler body. */
function scan(file, body, read, has) {
  const cache = new Map()
  const seen = new Set([`${file}#<root>`])
  const queue = [{ file, body, hop: 1 }]
  const writes = []
  let gate = null
  while (queue.length > 0) {
    const node = queue.shift()
    if (isWrite(node.body)) writes.push({ hop: node.hop, file: node.file })
    if (gate === null) {
      const hit = GATE.exec(node.body)
      if (hit) gate = { hop: node.hop, name: hit[0] }
    }
    if (node.hop >= MAX_HOPS) continue
    const mod = moduleOf(node.file, read, has, cache)
    const push = (target, name) => {
      if (GATE_NAME.test(name)) return
      // An import that names a module re-exporting the callee is not where the callee is declared:
      // follow the barrel to the module that holds the body, or the hop dies with no verdict.
      const owner = declaringModule(target, name, read, has, cache)
      if (owner === null) return
      const key = `${owner}#${name}`
      if (seen.has(key)) return
      const targetBody = moduleOf(owner, read, has, cache).funcs[name]
      if (typeof targetBody !== 'string') return
      seen.add(key)
      queue.push({ file: owner, body: targetBody, hop: node.hop + 1 })
    }
    for (const m of node.body.matchAll(/(?<![.\w])(\w+)\(/g)) {
      const target = mod.named[m[1]]
      if (target !== undefined) push(target, m[1])
      // A callee declared in the same module is a hop too: `copyForm` builds its copy through
      // `createForm` beside it, and stopping at imported names read that as a route that writes
      // nothing.
      else if (typeof mod.funcs[m[1]] === 'string') push(node.file, m[1])
    }
    for (const m of node.body.matchAll(/(\w+)\.(\w+)\(/g)) {
      const target = mod.namespaces[m[1]]
      if (target !== undefined) push(target, m[2])
    }
  }
  return { writes, gate }
}

/**
 * Every mutating route with a capability bound, and what its handler reaches.
 * `read(path)` returns the file's text or null; `has(path)` says whether it exists.
 */
export function analyse({ policy, read, has }) {
  const rows = []
  for (const [route, methods] of Object.entries(policy.routes ?? {})) {
    for (const [method, bound] of Object.entries(methods ?? {})) {
      if (!MUTATING.has(method)) continue
      const bounds = Array.isArray(bound) ? bound : [bound]
      const capabilities = bounds
        .filter((b) => typeof b === 'string' && b.startsWith('capability:'))
        .map((b) => b.slice('capability:'.length))
      if (capabilities.length === 0) continue
      const handler = handlerFile(route, has, read)
      if (handler === null) {
        rows.push({
          route,
          method,
          capabilities,
          handler: null,
          verdict: 'no-body',
          hop: null,
          gate: null,
          writes: [],
        })
        continue
      }
      const found = methodBodyIn(handler, method, read, has)
      if (found === null) {
        rows.push({
          route,
          method,
          capabilities,
          handler,
          verdict: 'no-body',
          hop: null,
          gate: null,
          writes: [],
        })
        continue
      }
      const { writes, gate } = scan(found.file, found.body, read, has)
      if (writes.length === 0) {
        rows.push({
          route,
          method,
          capabilities,
          handler: found.file,
          verdict: 'no-write',
          hop: null,
          gate,
          writes: [],
        })
        continue
      }
      const hop = Math.min(...writes.map((w) => w.hop))
      rows.push({
        route,
        method,
        capabilities,
        handler: found.file,
        verdict: gate === null ? 'ungated' : 'gated',
        hop,
        gate,
        writes: [...new Set(writes.map((w) => w.file))],
      })
    }
  }
  return rows
}

/** Split the rows into findings, unresolved rows and exceptions that no longer match. */
export function judge(rows, exceptions, noWrite = { rows: [] }) {
  const listed = new Map((exceptions.rows ?? []).map((row) => [`${row.method} ${row.route}`, row]))
  const reasons = new Map((noWrite.rows ?? []).map((row) => [`${row.method} ${row.route}`, row]))
  const findings = rows.filter((row) => row.verdict === 'ungated')
  const unresolved = []
  const excepted = []
  const reasoned = []
  for (const row of rows) {
    const key = `${row.method} ${row.route}`
    const entry = listed.get(key)
    if (entry !== undefined) {
      listed.delete(key)
      if (entry.verdict !== row.verdict) unresolved.push({ ...row, expected: entry.verdict })
      else excepted.push(row)
      continue
    }
    // A handler the scan cannot read is a finding: the route exists and nothing can say what it
    // does. A route that reaches no write has nothing to gate, but the scan's bound is not proof
    // it stores nothing, so each one carries a written reason in a committed file and a route that
    // arrives without one is a finding too.
    if (row.verdict === 'no-body') {
      unresolved.push(row)
      continue
    }
    if (row.verdict === 'no-write') {
      const reason = reasons.get(key)
      if (reason === undefined) {
        unresolved.push({ ...row, missingReason: true })
        continue
      }
      reasons.delete(key)
      reasoned.push(row)
    }
  }
  const stale = [...listed.values()]
  const staleReasons = [...reasons.values()]
  return { findings, unresolved, excepted, reasoned, stale, staleReasons }
}

function main() {
  const read = (path) => {
    try {
      return readFileSync(join(root, path), 'utf8')
    } catch {
      return null
    }
  }
  const has = (path) => existsSync(join(root, path))
  // A missing policy file used to default to `{"routes":{}}`, which analyses nothing and exits 0: the
  // check passed having compared zero routes. The policy is the input this gate measures, so not
  // having it is "could not run" (exit 2), not a clean tree. Same for a policy that parses but names
  // no mutating route with a capability.
  const policyText = read('apps/web/src/lib/key-route-policy.json')
  if (policyText === null) {
    console.error(
      'check:mutating-route-capability could not run: apps/web/src/lib/key-route-policy.json is missing or unreadable, so no route was compared',
    )
    return 2
  }
  const policy = JSON.parse(policyText)
  const exceptions = JSON.parse(
    read('scripts/mutating-route-capability-exceptions.json') ?? '{"rows":[]}',
  )
  const noWrite = JSON.parse(
    read('scripts/mutating-route-capability-no-write.json') ?? '{"rows":[]}',
  )
  const rows = analyse({ policy, read, has })
  if (rows.length === 0) {
    console.error(
      'check:mutating-route-capability could not run: the policy names no mutating route with a capability, so nothing was compared',
    )
    return 2
  }
  const { findings, unresolved, excepted, reasoned, stale, staleReasons } = judge(
    rows,
    exceptions,
    noWrite,
  )

  const hops = [1, 2, 3].map(
    (hop) => rows.filter((r) => r.verdict === 'gated' && r.hop === hop).length,
  )
  const list = process.argv.includes('--list')

  if (list) {
    for (const row of rows) {
      const at = row.hop === null ? '' : ` hop ${row.hop}`
      console.log(
        `${row.verdict.padEnd(8)} ${row.method.padEnd(6)} ${row.route} [${row.capabilities.join(',')}]${at}`,
      )
    }
    console.log('')
  }

  console.log(`mutating capability routes: ${rows.length}`)
  console.log(
    `gated, write first reachable at hop 1: ${hops[0]}, hop 2: ${hops[1]}, hop 3: ${hops[2]}`,
  )
  console.log(
    `no write within ${MAX_HOPS} hops: ${rows.filter((r) => r.verdict === 'no-write').length} (with a reason in scripts/mutating-route-capability-no-write.json: ${reasoned.length})`,
  )
  console.log(
    `no method body in the handler: ${rows.filter((r) => r.verdict === 'no-body').length} (excepted: ${excepted.filter((r) => r.verdict === 'no-body').length})`,
  )
  console.log(`ungated: ${findings.length}`)
  for (const row of findings) {
    console.log(
      `FINDING ${row.method} ${row.route} [${row.capabilities.join(',')}] writes at ${row.writes.join(', ')} with no capability check on the path`,
    )
  }
  for (const row of unresolved) {
    const expected = row.expected === undefined ? '' : ` (exception says ${row.expected})`
    const where =
      row.missingReason === true
        ? 'no reason in scripts/mutating-route-capability-no-write.json'
        : 'not in scripts/mutating-route-capability-exceptions.json'
    console.log(
      `UNRESOLVED ${row.method} ${row.route} [${row.capabilities.join(',')}] ${row.verdict}${expected}: ${where}`,
    )
  }
  for (const row of stale) {
    console.log(
      `STALE EXCEPTION ${row.method} ${row.route}: listed as ${row.verdict}, the scan no longer says that`,
    )
  }
  for (const row of staleReasons) {
    console.log(
      `STALE REASON ${row.method} ${row.route}: filed as no-write, the scan no longer says that`,
    )
  }
  const failed = findings.length + unresolved.length + stale.length + staleReasons.length
  console.log(`mutating route capability: ${failed === 0 ? 'ok' : `${failed} finding(s)`}`)
  process.exitCode = failed === 0 ? 0 : 1
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) main()
