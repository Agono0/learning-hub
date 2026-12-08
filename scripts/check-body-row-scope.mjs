#!/usr/bin/env node
/**
 * Fail when a handler takes an object id from the request body and uses it as a row selector
 * without a scope.
 *
 * The class (#2421, and the body half of #7089): a route reads `deckId`, `cardId`, `noteId` or a
 * list of them out of the request body, checks that someone is signed in and that they hold a
 * capability, and then hands the id to something that selects or writes a row by it alone. The
 * capability answers "may this principal act in this workspace", not "is this row in it", and a
 * body id is even further from a capability than a path id: the caller chooses it.
 *
 * Why this is a second check and not a wider first one: `check-row-scope.mjs` reads the id's
 * journey from `ctx.params`. It does not read the body, so the seven writers that #2421 fixed were
 * invisible to it, and so is the next one. The two checks share the signature reader and the
 * baseline semantics - a set that may only shrink, explained rows carrying their reason - so a
 * reader who knows one knows the other. They keep separate baselines because the two classes have
 * separate owners and a single number would hide which one moved.
 *
 * How it reads a file, and why:
 *
 *   the body's source   `const body = await readJson(req, schema)`, `await req.json()`, or a
 *                       schema's own `.parse(await req.json())`. A handler that never reads a body
 *                       has no body ids and is skipped.
 *
 *   the id's journey    `const { deckId } = body` -> `const id = Number(deckId)` ->
 *                       `getDeckCards(id)`, and the property form `body.cardId` used in place. Both
 *                       are followed to a fixed point, because a check that reads only the bare
 *                       destructured name finds a fraction of them.
 *
 *   what counts        a call whose callee is imported from a db/repository module, whose first
 *                       argument is the id or derived from it, that passes no scope argument, and
 *                       whose signature has no scope parameter; or an inline
 *                       `where(eq(<table>.<column>, <id>))` with no workspace or owner predicate in
 *                       the same argument.
 *
 *   what does not      a call to a guard whose name says it resolves a scope, when that call passes
 *                       the same id *and* a scope (`requireDeckInWorkspace(body.deckId,
 *                       principal.workspaceId)`). That call is the fix, and the id it covers is not
 *                       reported again for the rest of the method.
 *
 * What it does not do, and the run says so when it matters: it does not judge a call whose callee
 * signature it cannot find (`unjudged`, printed and a failure - a call it cannot resolve is not a
 * pass, and the run exits 2 rather than 1), it does not follow an id through a
 * helper of the handler's own, and it does not read a body id that arrives as a query string, a
 * header, or a form field - those are other classes.
 *
 * Usage:
 *   node scripts/check-body-row-scope.mjs
 *   node scripts/check-body-row-scope.mjs --root <checkout>          measure another tree
 *   node scripts/check-body-row-scope.mjs --base <ref>               the merge base to compare with
 *   node scripts/check-body-row-scope.mjs --write-baseline --reason '#2421'
 *   BODY_ROW_SCOPE_BASELINE=<path> node scripts/check-body-row-scope.mjs
 *
 * Exit codes are this repo's convention: 0 pass, 1 finding, 2 could not run.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { METHODS, shaOf, signatureCanScope, signatureIndex } from './check-row-scope.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)

/** Where the baseline lives, beside the other ratchets' baselines. */
export const BASELINE_FILE = 'scripts/body-row-scope-baseline.json'

/** The handler tree: one `route.ts` per route, keyed the way the policy table keys them. */
const HANDLER_ROOT = 'apps/web/src/server/handlers'

/** Modules whose functions select rows. */
const DB_MODULE =
  /^@learning-hub\/db|^@\/lib\/db|\/repos\/|-store$|\/store$|^@learning-hub\/core\/(db|data)/

/** The three ways a handler gets a parsed body, as `name` bound to the object. */
const BODY_SOURCES = [
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*await\s+(?:readJson|readBody|parseJson|readRequestJson)\(\s*req\b/g,
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*await\s+req\.json\(\)/g,
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*[A-Za-z_]\w*[Ss]chema\s*\.\s*parse\(\s*await\s+req\.json\(\)\s*\)/g,
]

/** A body key that names a row: `deckId`, `cardIds`, `deck_id`. */
const ID_KEY = /^[A-Za-z_]\w*(?:Id|Ids|_id|_ids)$/

/**
 * The derivations a body id travels through before it becomes a selector.
 *
 * `Number(deckId)`, `Number.parseInt(deckId, 10)`, `parseId(deckId)`, `String(deckId)` and the same
 * applied to a name already derived. Anything else is left alone rather than guessed at.
 */
const DERIVE = [
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*(?:Number\.parseInt|Number|parseInt|parseId|Number\.parseFloat|String)\s*\(\s*([A-Za-z_]\w*)/g,
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\s*(?:as\s+string|\?\?\s*'')/g,
]

/** A call argument that carries a scope: the caller's workspace, the row's owner, a principal. */
const SCOPE_ARG =
  /writeScope|principal|Principal|workspace|Workspace|scope\b|Scope\b|ownerId|actorId|memberId|pin\b/

/** A callee whose own name says it resolves a scope: it is the guard, not the row selector. */
const GUARD_NAME = /(scope|workspace|guard|assert|require|owned|inworkspace)/i

/** A predicate that narrows by workspace or owner. */
const SCOPE_PREDICATE = /workspaceId|workspace_id|ownerId|owner_id|actorId|actor_id|memberId/

const short = (sha) => (sha ? sha.slice(0, 8) : 'unavailable')

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (name === 'route.ts') out.push(full)
  }
  return out
}

/** Every call in `text` as `{ name, args }`, with balanced parentheses. */
function calls(text) {
  const out = []
  for (const m of text.matchAll(/([A-Za-z_]\w*)\s*\(/g)) {
    let i = m.index + m[0].length
    let depth = 1
    while (i < text.length && depth > 0) {
      if (text[i] === '(') depth += 1
      else if (text[i] === ')') depth -= 1
      i += 1
    }
    out.push({ name: m[1], args: text.slice(m.index + m[0].length, i - 1) })
  }
  return out
}

/** Split a call's argument string on its own top-level commas. */
function topArgs(args) {
  const out = []
  let depth = 0
  let cur = ''
  for (const ch of args) {
    if ('([{'.includes(ch)) depth += 1
    else if (')]}'.includes(ch)) depth -= 1
    if (ch === ',' && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur.trim() !== '') out.push(cur)
  return out.map((a) => a.trim())
}

/** The exported methods of a route file, each with its own body. */
function methodBodies(text) {
  const marks = [
    ...text.matchAll(
      new RegExp(`export\\s+(?:const|function|async function)\\s+(${METHODS.join('|')})\\b`, 'g'),
    ),
  ]
  const out = {}
  marks.forEach((m, index) => {
    const start = m.index
    const end = index + 1 < marks.length ? marks[index + 1].index : text.length
    out[m[1]] = text.slice(start, end)
  })
  return out
}

/** The imports of a file, as `local name -> module specifier`. */
function importsOf(text) {
  const out = new Map()
  for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
    for (const part of m[1].split(',')) {
      const pieces = part.trim().split(/\s+as\s+/)
      const local = pieces[pieces.length - 1].trim()
      if (local !== '') out.set(local, m[2])
    }
  }
  for (const m of text.matchAll(/import\s+\*\s+as\s+([A-Za-z_]\w*)\s*from\s*'([^']+)'/g)) {
    out.set(m[1], m[2])
  }
  return out
}

/** The names bound to a parsed request body: `body`, `payload`, `input`. */
export function bodyNames(text) {
  const names = new Set()
  for (const pattern of BODY_SOURCES) {
    for (const m of text.matchAll(pattern)) names.add(m[1])
  }
  names.delete('req')
  return names
}

/**
 * The body ids a method body names, as source expressions.
 *
 * Two forms, both kept verbatim because the call site may use either: a destructured local
 * (`deckId`, from `const { deckId } = body`) and a property read (`body.cardId`). A key that does
 * not end in `Id`/`Ids`/`_id` is not a row: `body.title` is a value, not a selector.
 */
export function bodyIdNames(methodBody, sources = null) {
  const bodyVars = sources ?? bodyNames(methodBody)
  const names = new Set()
  for (const name of bodyVars) {
    for (const m of methodBody.matchAll(
      new RegExp(`(?:const|let)\\s*\\{([^}]*)\\}\\s*=\\s*${escapeRe(name)}\\b`, 'g'),
    )) {
      for (const part of m[1].split(',')) {
        const pieces = part.trim().split(':')
        const local = (pieces[1] ?? pieces[0]).trim()
        const key = pieces[0].trim()
        if (ID_KEY.test(key) && /^[A-Za-z_]\w*$/.test(local)) names.add(local)
      }
    }
    for (const m of methodBody.matchAll(new RegExp(`${escapeRe(name)}\\.([A-Za-z_]\\w*)`, 'g'))) {
      if (ID_KEY.test(m[1])) names.add(`${name}.${m[1]}`)
    }
  }
  return names
}

/** The body ids plus every name derived from one, to a fixed point. */
export function derivedNames(body, seeds) {
  const names = new Set(seeds)
  let changed = true
  while (changed) {
    changed = false
    for (const pattern of DERIVE) {
      for (const m of body.matchAll(pattern)) {
        if (names.has(m[2]) && !names.has(m[1])) {
          names.add(m[1])
          changed = true
        }
      }
    }
  }
  return names
}

/** Whether `text` names `id`, without matching a longer identifier that ends with it. */
function mentions(text, id) {
  return new RegExp(`(?<![\\w.])${escapeRe(id)}(?![\\w])`).test(text)
}

/** The body-row-scope findings in one handler file. */
export function findingsInFile(file, root, signatures) {
  const text = readFileSync(file, 'utf8')
  const route = `/${relative(join(root, HANDLER_ROOT), file).replace(/\/?route\.ts$/, '')}`
  const imports = importsOf(text)
  const sources = bodyNames(text)
  const out = []
  const unjudged = []
  for (const [method, body] of Object.entries(methodBodies(text))) {
    const seeds = bodyIdNames(body, sources)
    if (seeds.size === 0) continue
    const names = derivedNames(body, seeds)
    const mentionsId = (text) => [...names].some((id) => mentions(text, id))
    const hits = []

    // A guard that takes the same id and a scope is the fix. Every id it covers is dropped for the
    // rest of the method, so the route is not reported once for the guard and again for the write.
    const checked = new Set()
    for (const call of calls(body)) {
      if (!GUARD_NAME.test(call.name)) continue
      const args = topArgs(call.args)
      const idArgs = args.filter((a) => mentionsId(a))
      if (idArgs.length === 0) continue
      if (!args.some((a) => SCOPE_ARG.test(a))) continue
      for (const id of names) if (idArgs.some((a) => mentions(a, id))) checked.add(id)
    }
    const covered = (text) => [...names].some((id) => checked.has(id) && mentions(text, id))

    for (const call of calls(body)) {
      const spec = imports.get(call.name)
      if (!spec || !DB_MODULE.test(spec)) continue
      if (GUARD_NAME.test(call.name)) continue
      const args = topArgs(call.args)
      const first = args[0] ?? ''
      // The id has to be the selector, not an incidental argument: a call whose first argument is an
      // object literal or a callback (`logDeletion({ itemId })`, `withTransaction((tx) => …)`) is not
      // selecting the row, whatever else it does with the id.
      if (first.trimStart().startsWith('{') || first.includes('=>')) continue
      if (!mentionsId(first)) continue
      if (args.some((a) => SCOPE_ARG.test(a))) continue
      if (covered(first)) continue
      const canScope = signatureCanScope(signatures.get(call.name))
      if (canScope === null) {
        unjudged.push(`${method} ${route} -> ${call.name} (no signature found)`)
        continue
      }
      if (canScope) continue
      hits.push(`${call.name}(…) selects by an id from the body alone`)
    }

    // The inline shape: `where(eq(<table>.<column>, <id>))` with no scope predicate in the same
    // argument. `and(eq(...id...), eq(...workspaceId...))` is the fix and does not match.
    for (const call of calls(body)) {
      if (call.name !== 'where') continue
      if (!/\beq\(\s*[A-Za-z_][\w.]*\.(?:id|Id)\s*,/.test(call.args)) continue
      if (!mentionsId(call.args)) continue
      if (SCOPE_PREDICATE.test(call.args)) continue
      if (covered(call.args)) continue
      hits.push('where(eq(<table>.id, <id from the body>)) with no workspace predicate')
    }

    if (hits.length > 0)
      out.push({ route: `/api${route}`, method, detail: [...new Set(hits)], checked: checked.size })
  }
  return { findings: out, unjudged }
}

/** Every body-row-scope finding in the tree, ordered by route then method. */
export function scanBodyRowScope(root = REPO_ROOT) {
  const signatures = signatureIndex(root)
  const files = walk(join(root, HANDLER_ROOT))
  const findings = []
  const unjudged = []
  for (const file of files) {
    const result = findingsInFile(file, root, signatures)
    findings.push(...result.findings)
    unjudged.push(...result.unjudged)
  }
  findings.sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method))
  return { files: files.length, findings, unjudged }
}

const keyOf = (hit) => `${hit.method} ${hit.route}`

export const NOT_A_ROW_SCOPE_GAP = 'not a row-scope gap'
export const WRITER_GAP = 'writer'

/** Pairs the baseline records as having no owner column to scope on, with the table and reason. */
export function schemaGaps(baseline) {
  const tables = baseline?.unscopableUntilSchema?.tables ?? {}
  const pairs = new Map()
  for (const [table, entry] of Object.entries(tables)) {
    for (const pair of Array.isArray(entry?.pairs) ? entry.pairs : []) {
      pairs.set(pair, { table, reason: String(entry?.reason ?? '') })
    }
  }
  return pairs
}

/** Findings where the row is real but it is not the caller's row to scope, with the reason per pair. */
export function otherExplanations(baseline) {
  const pairs = baseline?.explainedOtherwise?.pairs ?? {}
  const out = new Map()
  for (const [pair, reason] of Object.entries(pairs)) out.set(pair, String(reason ?? ''))
  return out
}

/**
 * Findings that are about the writer rather than the route: the handler cannot scope because
 * something else writes the row without an owner. Each pair carries the sentence that says what the
 * writer does, so the next reader can check the claim instead of trusting the entry.
 */
export function writerExplanations(baseline) {
  const pairs = baseline?.writerGaps?.pairs ?? {}
  const out = new Map()
  for (const [pair, reason] of Object.entries(pairs)) out.set(pair, String(reason ?? ''))
  return out
}

/** Every pair the baseline explains, from any of the three sections. */
export function explainedMap(baseline) {
  const out = new Map()
  for (const [pair, entry] of schemaGaps(baseline)) out.set(pair, entry)
  for (const [pair, reason] of otherExplanations(baseline)) {
    if (!out.has(pair)) out.set(pair, { table: NOT_A_ROW_SCOPE_GAP, reason })
  }
  for (const [pair, reason] of writerExplanations(baseline)) {
    if (!out.has(pair)) out.set(pair, { table: WRITER_GAP, reason })
  }
  return out
}

/** Explained entries that name neither a table nor a reason: an explanation that explains nothing. */
export function explainedGaps(baseline) {
  const out = []
  const tables = baseline?.unscopableUntilSchema?.tables ?? {}
  for (const [table, entry] of Object.entries(tables)) {
    const pairs = Array.isArray(entry?.pairs) ? entry.pairs : []
    const reason = String(entry?.reason ?? '').trim()
    if (pairs.length === 0 || reason === '') out.push(table)
  }
  const declared = baseline?.unscopableUntilSchema?.count
  const listed = [...schemaGaps(baseline).keys()].length
  if (typeof declared === 'number' && declared !== listed) out.push('unscopableUntilSchema count')
  for (const [pair, reason] of otherExplanations(baseline)) if (reason.trim() === '') out.push(pair)
  for (const [pair, reason] of writerExplanations(baseline))
    if (reason.trim() === '') out.push(pair)
  const declaredOther = baseline?.explainedOtherwise?.count
  if (typeof declaredOther === 'number' && declaredOther !== otherExplanations(baseline).size) {
    out.push('explainedOtherwise count')
  }
  const declaredWriter = baseline?.writerGaps?.count
  if (typeof declaredWriter === 'number' && declaredWriter !== writerExplanations(baseline).size) {
    out.push('writerGaps count')
  }
  return out
}

/** The tree against the baseline. Pure. */
export function compare(current, baseline) {
  const gaps = explainedMap(baseline)
  const now = current.map(keyOf)
  const nowAll = new Set(now)
  const explained = now.filter((key) => gaps.has(key))
  const actionable = now.filter((key) => !gaps.has(key))
  const before = Array.isArray(baseline?.unscoped) ? baseline.unscoped.slice() : []
  const nowSet = new Set(actionable)
  const beforeSet = new Set(before)
  const added = actionable.filter((key) => !beforeSet.has(key)).sort()
  const cleared = before.filter((key) => !nowSet.has(key)).sort()
  const staleExplained = [...gaps.keys()].filter((key) => !nowAll.has(key)).sort()
  return {
    count: actionable.length,
    baselineCount: baseline?.count,
    explained: explained.length,
    staleExplained,
    added,
    cleared,
    consistent: Array.isArray(baseline?.unscoped) && before.length === baseline.count,
    verdict: added.length > 0 ? 'added' : cleared.length > 0 ? 'lower' : 'level',
  }
}

/** The pairs a baseline records. */
export function baselinePairs(baseline) {
  return Array.isArray(baseline?.unscoped) ? baseline.unscoped.slice() : []
}

/** Pairs this file holds that the file at the merge base did not: a baseline may only shrink. */
export function baselineGrowth(baseline, base) {
  if (base === null) return { compared: false, grew: [] }
  const before = new Set(baselinePairs(base))
  return {
    compared: true,
    grew: baselinePairs(baseline)
      .filter((key) => !before.has(key))
      .sort(),
  }
}

/** Pairs with no issue recorded against them. */
export function reasonGaps(baseline) {
  const reasons = baseline?.reasons ?? {}
  return baselinePairs(baseline)
    .filter((key) => typeof reasons[key] !== 'string' || reasons[key].trim() === '')
    .sort()
}

/** The baseline body for a measurement. */
export function baselineBody(pairs, measuredAt, previous, reason) {
  const gaps = explainedMap(previous)
  const explained = pairs.filter((key) => gaps.has(key))
  const actionable = pairs.filter((key) => !gaps.has(key))
  const reasons = {}
  const before = previous?.reasons ?? {}
  for (const key of actionable) reasons[key] = before[key] ?? reason
  const tables = {}
  for (const [table, entry] of Object.entries(previous?.unscopableUntilSchema?.tables ?? {})) {
    const kept = (Array.isArray(entry?.pairs) ? entry.pairs : []).filter((key) =>
      explained.includes(key),
    )
    if (kept.length > 0) tables[table] = { reason: entry.reason, pairs: kept }
  }
  const kept = Object.values(tables).reduce((n, entry) => n + entry.pairs.length, 0)
  const otherKept = {}
  for (const [pair, why] of Object.entries(previous?.explainedOtherwise?.pairs ?? {})) {
    if (explained.includes(pair)) otherKept[pair] = why
  }
  const writerKept = {}
  for (const [pair, why] of Object.entries(previous?.writerGaps?.pairs ?? {})) {
    if (explained.includes(pair)) writerKept[pair] = why
  }
  return {
    $comment:
      "Generated by `node scripts/check-body-row-scope.mjs --write-baseline --reason '#2421'`. The route-methods that take an object id from the request body and use it as a row selector with no scope - a repository call whose first argument is the id and whose signature cannot narrow by workspace or owner, or an inline `where(eq(<table>.id, id))` with no workspace predicate - when this was measured at the sha below, and that a guard or a row predicate can still fix. The check compares the SET: a pair present in the tree and absent here is a finding, even when another pair left and the number is unchanged. `reasons` records the issue each pair was accepted under. The file may only shrink. Findings that no predicate can fix are not in this list: they are in `unscopableUntilSchema` (the table has no owner column and no foreign key that reaches one), in `explainedOtherwise` (the row is real but it is not the caller's row to scope) or in `writerGaps` (the route cannot scope because something writes the row with no owner, and the sentence says what that writer does); all three are printed as explained rather than counted, and the check fails if one of them stops being a finding while its entry stays.",
    measuredAt,
    count: actionable.length,
    unscoped: actionable,
    reasons,
    unscopableUntilSchema: {
      $comment:
        'Each table here has no workspace, actor, owner or creator column and no foreign key that reaches one, so there is nothing for a row predicate to compare against. Scoping these rows is a schema step, not a route change.',
      count: kept,
      tables,
    },
    explainedOtherwise: {
      $comment:
        "Findings where the row is real but it is not the caller's row to scope: an id the body names that selects a shared or install-level row, or a row whose owner is the route's own subject rather than the caller. Each pair carries its own reason because the shape differs. The check fails if an entry here stops being a finding while it stays.",
      count: Object.keys(otherKept).length,
      pairs: otherKept,
    },
    writerGaps: {
      $comment:
        'Findings that are about the writer, not the route: the handler cannot scope because the row is written with no owner at all. The sentence per pair says what the writer does and what would have to change first, so a reader can check the claim rather than trust it. Each sentence makes two claims - the route cannot scope, and something writes the row with no owner - and they go stale separately: a route that starts passing a scope leaves the second claim true, so the pair stays. A passing comparison therefore means at least one clause still holds, not that the whole sentence does; read the sentence before trusting the entry, and split a pair into one claim each if it is edited.',
      count: Object.keys(writerKept).length,
      pairs: writerKept,
    },
  }
}

function baselineAtMergeBase(root, ref) {
  let mergeBase = ''
  try {
    mergeBase = execFileSync('git', ['-C', root, 'merge-base', 'HEAD', ref], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return { sha: null, baseline: null }
  }
  if (!mergeBase) return { sha: null, baseline: null }
  try {
    const raw = execFileSync('git', ['-C', root, 'show', `${mergeBase}:${BASELINE_FILE}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return { sha: mergeBase, baseline: JSON.parse(raw) }
  } catch {
    return { sha: mergeBase, baseline: null }
  }
}

/**
 * The exit code for a run, from what it measured. Pure, and exported so a test can assert it without
 * a checkout: `main()` returns 1 from every finding and baseline branch before it reaches here, so
 * the ordering that matters - a finding is exit 1 even when the same run could not judge other
 * calls, and only a run with no finding and an unjudged call is the could-not-run - is the whole of
 * this function. Exit 2 is what `run-checks.mjs:567` reports as COULD-NOT-RUN rather than a pass.
 */
export function verdictFor({ findings = 0, unjudged = 0 }) {
  if (findings > 0) return 1
  if (unjudged > 0) return 2
  return 0
}

function main() {
  const argv = process.argv.slice(2)
  const flag = (name) => {
    const at = argv.indexOf(name)
    return at >= 0 ? (argv[at + 1] ?? '') : null
  }
  const root = resolve(flag('--root') ?? process.env.LH_GATE_ROOT ?? REPO_ROOT)
  const baselinePath = resolve(process.env.BODY_ROW_SCOPE_BASELINE ?? join(root, BASELINE_FILE))
  const baseRef = flag('--base') ?? 'origin/main'
  const writing = argv.includes('--write-baseline')
  const reason = flag('--reason')
  const sha = shaOf(root)

  if (!existsSync(join(root, HANDLER_ROOT))) {
    console.log(`body row scope: no ${HANDLER_ROOT} under ${root} sha=${short(sha)}`)
    console.log('  nothing was compared: this is not a checkout of this repo')
    return 2
  }

  const scan = scanBodyRowScope(root)
  if (scan.files === 0) {
    console.log(`body row scope: the scan found no route files at sha=${short(sha)}`)
    console.log('  nothing was compared: an empty scan is not a pass')
    return 2
  }
  for (const line of scan.unjudged) console.log(`body row scope: could not judge ${line}`)

  const pairs = scan.findings.map(keyOf)
  const atBase = baselineAtMergeBase(root, baseRef)

  if (writing) {
    const previous = existsSync(baselinePath)
      ? JSON.parse(readFileSync(baselinePath, 'utf8'))
      : { unscoped: [], reasons: {} }
    const before = new Set(baselinePairs(previous))
    const arriving = pairs.filter((key) => !before.has(key))
    const unstated = arriving.filter((key) => (previous?.reasons ?? {})[key] === undefined)
    if (unstated.length > 0 && (reason === null || reason.trim() === '')) {
      console.log(
        `body row scope: ${unstated.length} pair(s) would arrive with no reason sha=${short(sha)}`,
      )
      for (const key of unstated) console.log(`  + ${key}`)
      console.log("  pass --reason '#issue' so each arrival is recorded")
      return 2
    }
    const body = baselineBody(pairs, atBase.sha ?? sha, previous, reason ?? '')
    writeFileSync(baselinePath, `${JSON.stringify(body, null, 2)}\n`)
    console.log(
      `body row scope: wrote ${baselinePath} count=${body.count} measured-at=${short(body.measuredAt)}`,
    )
    for (const key of arriving) console.log(`  + ${key}   ${body.reasons[key]}`)
    for (const key of [...before].filter((k) => !pairs.includes(k)).sort()) {
      console.log(`  - ${key}   no longer a row selector without a scope`)
    }
    return 0
  }

  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    console.log(`body row scope: no readable baseline at ${baselinePath} sha=${short(sha)}`)
    console.log('  nothing was compared: run --write-baseline --reason once')
    return 2
  }
  if (!Array.isArray(baseline.unscoped) || baseline.unscoped.length !== baseline.count) {
    console.log(
      `body row scope: baseline count=${baseline.count} does not match its list sha=${short(sha)}`,
    )
    console.log('  nothing was compared: the file has been hand edited')
    return 2
  }
  const explainedWithoutReason = explainedGaps(baseline)
  if (explainedWithoutReason.length > 0) {
    console.log(
      `body row scope: ${explainedWithoutReason.length} explained entr(y/ies) with no table or no reason sha=${short(sha)}`,
    )
    for (const entry of explainedWithoutReason) console.log(`  ? ${entry}`)
    console.log('  an explanation that names neither the row nor the reason explains nothing')
    return 1
  }
  const gapMap = explainedMap(baseline)
  const result = compare(scan.findings, baseline)
  const detail = new Map(scan.findings.map((hit) => [keyOf(hit), hit.detail]))
  // Printed before every verdict branch: this function used to return from three of them above the
  // summary, so the check's main red - route-methods that select a row from the body id with no
  // scope - printed its own detail and never said how many row selectors or route files it measured.
  // Same shape and same fix as check-row-scope (#7738, #7806).
  const explainedNow = [...gapMap.entries()].filter(([key]) => pairs.includes(key))
  const schemaNow = explainedNow.filter(
    ([, value]) => value.table !== NOT_A_ROW_SCOPE_GAP && value.table !== WRITER_GAP,
  )
  const writerNow = explainedNow.filter(([, value]) => value.table === WRITER_GAP)
  const otherNow = explainedNow.filter(([, value]) => value.table === NOT_A_ROW_SCOPE_GAP)
  const explainedTables = [...new Set(schemaNow.map(([, value]) => value.table))].sort()
  console.log(
    `body row scope: ${result.count} row selector(s) with no scope, baseline ${result.baselineCount}, ` +
      `${schemaNow.length} explained as unscopable-until-schema ` +
      `(${explainedTables.length} table(s)), ` +
      `${writerNow.length} explained as a writer gap, ` +
      `${otherNow.length} explained as not the caller's row, ` +
      `scanned ${scan.files} route files at sha=${short(sha)}`,
  )
  for (const [key, value] of writerNow.sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(`  = ${key}   ${value.reason}`)
  }
  for (const [key] of otherNow.sort((a, b) => a[0].localeCompare(b[0]))) console.log(`  = ${key}`)
  if (result.verdict === 'lower') {
    console.log(
      `  ${result.cleared.length} pair(s) no longer a finding: the baseline can be lowered`,
    )
    for (const key of result.cleared) console.log(`  - ${key}`)
  }
  const staleExplained = [...gapMap.keys()].filter((key) => !pairs.includes(key)).sort()
  if (staleExplained.length > 0) {
    console.log(
      `body row scope: ${staleExplained.length} explained row(s) are no longer findings sha=${short(sha)}`,
    )
    for (const key of staleExplained) {
      console.log(`  - ${key}   ${gapMap.get(key).table}: remove the entry, it is fixed or gone`)
    }
    console.log('  an explanation that outlives its finding is a number nobody can trust')
    return 1
  }
  const gaps = reasonGaps(baseline)
  if (gaps.length > 0) {
    console.log(`body row scope: ${gaps.length} baseline row(s) with no reason sha=${short(sha)}`)
    for (const key of gaps) console.log(`  ? ${key}`)
    return 1
  }
  const growth = baselineGrowth(baseline, atBase.baseline)
  if (growth.grew.length > 0) {
    console.log(
      `body row scope: the baseline grew by ${growth.grew.length} pair(s) against ${short(atBase.sha)} sha=${short(sha)}`,
    )
    for (const key of growth.grew) console.log(`  + ${key}`)
    console.log('  a baseline may only shrink: scope the route, or fix the finding')
    return 1
  }

  if (result.verdict === 'added') {
    console.log(
      `body row scope: ${result.added.length} route-method(s) select a row by an id from the body with no scope sha=${short(sha)}`,
    )
    for (const key of result.added) {
      console.log(`  + ${key}`)
      for (const line of detail.get(key) ?? []) console.log(`      ${line}`)
    }
    console.log(
      '  take the id the body names and resolve it with the caller in the same call, or pass a scope:',
    )
    console.log(
      '  requireDeckInWorkspace(body.deckId, principal.workspaceId) before the write, or a callee',
    )
    console.log('  whose signature carries the workspace')
    return 1
  }
  // A call this gate could not judge is a could-not-run, not a finding: #7560 settled the same
  // question for check:row-scope, and the two gates answer one question. Exit 2 is this repo
  // could-not-run code, which run-checks.mjs reports as COULD-NOT-RUN, so a lane that broke
  // nothing is not told it broke something and the reds stay readable.
  if (scan.unjudged.length > 0) {
    console.log(
      `  ${scan.unjudged.length} call(s) could not be judged (printed above), and this check cannot answer for them`,
    )
    console.log(
      '  a call whose callee signature cannot be found is not a pass: give the callee a signature this scan can read, or make the call one it can see through',
    )
    return verdictFor({ unjudged: scan.unjudged.length })
  }
  return verdictFor({})
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main()
}
