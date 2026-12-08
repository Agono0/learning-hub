#!/usr/bin/env node
/**
 * Fail when a handler that takes an object id from the address uses it as a row selector without a
 * scope.
 *
 * The class (#7089): a route takes `[id]` from the path, checks that someone is signed in and that
 * they hold a capability, and then hands the id to something that selects a row by it alone. A
 * capability answers "may this principal act in this workspace", not "is this row in it". Where the
 * second question is never asked, an API key - and any member session - acts on any id it can name,
 * and a write is a write.
 *
 * Why a check and not a survey: the survey at 2208f70cf found 24 handlers whose row selector cannot
 * scope, in a tree where 202 handlers take an id from the path. That number only goes down if
 * something notices the 25th. The issue itself was a token test, and so was #2750 before it; both
 * counted handlers that *name* a guard, and two of them, run on the same tree, disagreed by 22 files
 * because their guard lists differed. A list of guard names is the part that goes stale, so this file
 * does not keep one. It reads the two things that cannot drift apart from the code:
 *
 *   the id's journey      `const { id } = await ctx.params` -> `const noteId = Number(id)` ->
 *                         `getNoteDetail(noteId)`. Following the derivation is not an optimisation:
 *                         a first pass that read only `fn(id)` with a bare single argument found 4 of
 *                         the 24, and a gate that finds a sixth of the gaps reads as coverage while
 *                         hiding the rest. The derivation list below is the mandatory part.
 *
 *   the callee's signature  a function declared `(id, opts)` cannot scope whatever the handler does.
 *                         Signatures are read from the tree, so a repository function that grows a
 *                         workspace parameter stops being a finding on the same commit.
 *
 * Two shapes count as a row selector:
 *
 *   a call      `fn(x)` where `x` is the id or derived from it, `fn` comes from a db/repository
 *               module, no argument carries a scope, and the signature has no scope parameter.
 *   a query     `where(eq(<table>.id, x))` with no workspace or owner predicate anywhere in the same
 *               `where(...)` argument. `focus/[id]` is this shape: it never reaches a repository
 *               function at all, so a check that read only repository calls would miss it.
 *
 * What it does not do, and the run says so when it matters: it does not judge a call whose callee
 * signature it cannot find. Those calls are printed as `unjudged`, and a run that could not judge any
 * of them exits 2 rather than 0, so `run-checks` reports COULD-NOT-RUN instead of a green that covers
 * the gap (#7560). It also does not follow an id through a function of the handler's own that takes it
 * as an argument (`pick(rows, id)` is not a row selector), and it does not read a raw
 * `db.select().from(t)` whose `where` names the id as a variable other than one derived above.
 *
 * Usage:
 *   node scripts/check-row-scope.mjs
 *   node scripts/check-row-scope.mjs --root <checkout>          measure another tree
 *   node scripts/check-row-scope.mjs --base <ref>               the merge base to compare with
 *   node scripts/check-row-scope.mjs --write-baseline --reason '#7089'
 *   ROW_SCOPE_BASELINE=<path> node scripts/check-row-scope.mjs
 *
 * Exit codes are this repo's convention: 0 pass, 1 finding, 2 could not run.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)

/** Where the baseline lives, beside the other ratchets' baselines. */
export const BASELINE_FILE = 'scripts/row-scope-baseline.json'

/** The handler tree: one `route.ts` per route, keyed the way the policy table keys them. */
const HANDLER_ROOT = 'apps/web/src/server/handlers'

/** Modules whose functions select rows. */
const DB_MODULE =
  /^@learning-hub\/db|^@\/lib\/db|\/repos\/|-store$|\/store$|^@learning-hub\/core\/(db|data)/

/**
 * The derivations an id travels through before it becomes a selector.
 *
 * `Number(id)`, `Number.parseInt(id, 10)`, `parseInt(id)`, `parseId(id)`, `String(id)` and the same
 * applied to a name already derived. Anything else is left alone rather than guessed at.
 */
const DERIVE = [
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*(?:Number\.parseInt|Number|parseInt|parseId|Number\.parseFloat|String)\s*\(\s*([A-Za-z_]\w*)/g,
  /(?:const|let)\s+([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\s*(?:as\s+string|\?\?\s*'')/g,
]

/** A call argument that carries a scope: the caller's workspace, the row's owner, a principal. */
const SCOPE_ARG =
  /writeScope|principal|Principal|workspace|Workspace|scope\b|Scope\b|ownerId|actorId|memberId|pin\b/

/**
 * A call that resolves a row's scope and refuses when the caller may not act on it. Used only to
 * decide which bucket a finding lands in - `findings` fail, `reviewed` are printed - never to decide
 * that a route is safe: the survey that named this class measured 22 files of disagreement between
 * two such lists, which is why the failing bucket is the one that does not consult it.
 */
const SCOPE_MECHANISM =
  /\b(sourceFor|formInScope|requireRaidSeat|requireDeckInWorkspace|requireDeckRowInCallerWorkspace|scopedPage|assertInkOwnerScope|requireOwnedRow|requireEndpointWorkspace|requireRuleWorkspace|getCommentWorkspace|scopedCommentId|scopedThread|requireWorkspaceMember|assertStoredWorkspace|assertPageWritable|getPartyRaidWorkspace|ownBank|assertEdgesJoinItems|pageScope|databaseScope|examWorkspace|sourcesWorkspace|workspaceOf|writeScope|requireKeyHolds)\s*\(/

/** A callee whose own name says it resolves a scope: it is the guard, not the row selector. */
const GUARD_NAME = /(scope|workspace|guard|assert|require|owned|inworkspace)/i

/** A predicate that narrows by workspace or owner. */
const SCOPE_PREDICATE = /workspaceId|workspace_id|ownerId|owner_id|actorId|actor_id|memberId/

/** The methods a route file can export. */
export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

const short = (sha) => (sha ? sha.slice(0, 8) : 'unavailable')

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

/** The names bound from the path: `ctx.params.id`, `await ctx.params`, `await params`. */
export function pathNames(text) {
  const names = new Set()
  for (const m of text.matchAll(/(?:ctx\.)?params\.([A-Za-z_]\w*)/g)) names.add(m[1])
  for (const m of text.matchAll(/(?:const|let)\s*\{([^}]*)\}\s*=\s*await\s+(?:ctx\.)?params\b/g)) {
    for (const part of m[1].split(',')) {
      const name = part.includes(':') ? part.split(':')[1] : part
      const trimmed = name.trim()
      if (/^[A-Za-z_]\w*$/.test(trimmed)) names.add(trimmed)
    }
  }
  names.delete('params')
  return names
}

/** The path names plus every name derived from one, to a fixed point. */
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
  for (const m of text.matchAll(/import\s+\*\s+as\s+([A-Za-z_]\w*)\s+from\s*'([^']+)'/g)) {
    out.set(m[1], m[2])
  }
  return out
}

/** Every exported function's parameter list, from the tree. Multi-line signatures included. */
export function signatureIndex(root) {
  const index = new Map()
  const bases = ['packages/db/src', 'apps/web/src', 'packages/core/src']
  const visit = (dir) => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const stat = statSync(full)
      if (stat.isDirectory()) {
        visit(full)
        continue
      }
      if (!name.endsWith('.ts') || name.endsWith('.test.ts')) continue
      const text = readFileSync(full, 'utf8')
      for (const m of text.matchAll(
        /export\s+(?:async\s+)?function\s+([A-Za-z_]\w*)\s*(?:<[^>]*>)?\s*\(/g,
      )) {
        let i = m.index + m[0].length
        let depth = 1
        while (i < text.length && depth > 0) {
          if (text[i] === '(') depth += 1
          else if (text[i] === ')') depth -= 1
          i += 1
        }
        const params = text.slice(m.index + m[0].length, i - 1)
        if (!index.has(m[1])) index.set(m[1], params)
      }
    }
  }
  for (const base of bases) visit(join(root, base))
  return index
}

/**
 * Whether a signature can scope at all.
 *
 * `opts: { db?: LearningHubDB }` is a handle, not a scope, so it is removed before the test: a
 * function whose only second parameter is the database cannot narrow by workspace, and calling it
 * with an id alone is the finding this check exists for.
 */
export function signatureCanScope(params) {
  if (typeof params !== 'string') return null
  const withoutHandle = params.replace(/\bopts\b[^,)]*/g, '')
  return /workspaceId|workspace_id|scope|Scope|ownerId|owner_id|principal|Principal|actorId/.test(
    withoutHandle,
  )
}

/** Whether a handler file names a scope mechanism anywhere: the bucket decision, never a verdict. */
function namesScopeMechanism(text) {
  return SCOPE_MECHANISM.test(text)
}

/** The row-scope findings in one handler file. */
export function findingsInFile(file, root, signatures) {
  const text = readFileSync(file, 'utf8')
  const route = `/${relative(join(root, HANDLER_ROOT), file).replace(/\/?route\.ts$/, '')}`
  const imports = importsOf(text)
  const seeds = pathNames(text)
  const out = []
  const unjudged = []
  for (const [method, body] of Object.entries(methodBodies(text))) {
    const names = derivedNames(body, seeds)
    if (names.size === 0) continue
    const mentionsId = (s) => [...names].some((n) => new RegExp(`\\b${n}\\b`).test(s))
    const hits = []
    for (const call of calls(body)) {
      const spec = imports.get(call.name)
      if (!spec || !DB_MODULE.test(spec)) continue
      if (GUARD_NAME.test(call.name)) continue
      const args = topArgs(call.args)
      if (!args.some(mentionsId)) continue
      // The id has to be the selector, not an incidental argument: a call whose first argument is an
      // object literal or a callback (`logDeletion({ itemId })`, `withTransaction((tx) => …)`) is not
      // selecting the row, whatever else it does with the id.
      const first = args[0] ?? ''
      if (first.trimStart().startsWith('{') || first.includes('=>')) continue
      if (!mentionsId(first)) continue
      if (args.some((a) => SCOPE_ARG.test(a))) continue
      const canScope = signatureCanScope(signatures.get(call.name))
      if (canScope === null) {
        unjudged.push(`${method} ${route} -> ${call.name} (no signature found)`)
        continue
      }
      if (canScope) continue
      hits.push(`${call.name}(…) selects by the id alone`)
      continue
    }
    // The inline shape: `where(eq(<table>.id, <id>))` with no scope predicate in the same argument.
    for (const call of calls(body)) {
      if (call.name !== 'where') continue
      if (!/\beq\(\s*[A-Za-z_][\w.]*\.id\s*,/.test(call.args)) continue
      if (!mentionsId(call.args)) continue
      if (SCOPE_PREDICATE.test(call.args)) continue
      hits.push('where(eq(<table>.id, id)) with no workspace predicate')
    }
    if (hits.length > 0)
      out.push({
        route: `/api${route}`,
        method,
        detail: [...new Set(hits)],
        reviewed: namesScopeMechanism(text),
      })
  }
  return { findings: out, unjudged }
}

/** Every row-scope finding in the tree, ordered by route then method. */
export function scanRowScope(root = REPO_ROOT) {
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

/**
 * The pairs the baseline records as having no owner column to scope on, with the table and reason.
 *
 * A finding whose table has no workspace, actor, owner or creator column and no foreign key that
 * reaches one cannot be fixed by a predicate. Counting it beside the ones that can be fixed would
 * put a number on the board that no route change can move, and leaving it unrecorded would make the
 * check fail forever. So it is recorded here, printed as explained, and kept out of the count.
 */
export function schemaGaps(baseline) {
  const tables = baseline?.unscopableUntilSchema?.tables ?? {}
  const gaps = new Map()
  for (const [table, entry] of Object.entries(tables)) {
    for (const pair of Array.isArray(entry?.pairs) ? entry.pairs : []) {
      gaps.set(pair, { table, reason: String(entry?.reason ?? '') })
    }
  }
  return gaps
}

/**
 * Findings where the row is real but it is not the caller's row to scope, with the reason per pair.
 *
 * A share token the route reads no session for, a shared collection the route exists to install, a
 * moderation decision, a staff-level authoring action. These are not schema gaps - the table may well
 * have an owner column - and they are not fixes: the reason each pair carries is why a predicate here
 * would invent a principal or break the feature.
 */
export const NOT_A_ROW_SCOPE_GAP = 'not a row-scope gap'

export function otherExplanations(baseline) {
  const pairs = baseline?.explainedOtherwise?.pairs ?? {}
  const out = new Map()
  for (const [pair, reason] of Object.entries(pairs)) out.set(pair, String(reason ?? ''))
  return out
}

/** Every pair the baseline explains, from either section. */
export function explainedMap(baseline) {
  const out = new Map()
  for (const [pair, entry] of schemaGaps(baseline)) out.set(pair, entry)
  for (const [pair, reason] of otherExplanations(baseline)) {
    if (!out.has(pair)) out.set(pair, { table: NOT_A_ROW_SCOPE_GAP, reason })
  }
  return out
}

/** Explained pairs whose entry does not say why: an explanation that explains nothing. */
export function explainedGaps(baseline) {
  const tables = baseline?.unscopableUntilSchema?.tables ?? {}
  const out = []
  for (const [table, entry] of Object.entries(tables)) {
    const pairs = Array.isArray(entry?.pairs) ? entry.pairs : []
    const reason = String(entry?.reason ?? '').trim()
    if (pairs.length === 0 || reason === '') out.push(table)
  }
  const declared = baseline?.unscopableUntilSchema?.count
  const listed = [...schemaGaps(baseline).keys()].length
  if (declared !== listed) out.push(`count=${declared} lists=${listed}`)
  const other = otherExplanations(baseline)
  for (const [pair, reason] of other) if (reason.trim() === '') out.push(pair)
  const declaredOther = baseline?.explainedOtherwise?.count
  if (declaredOther !== undefined && declaredOther !== other.size)
    out.push(`explainedOtherwise count=${declaredOther} lists=${other.size}`)
  return out.sort()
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
  // An explanation that no longer describes the tree is the same dishonesty as a fixed finding that
  // is still counted, in the other direction: the file claims a schema gap the tree does not have.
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
  const gaps = schemaGaps(previous)
  const explained = pairs.filter((key) => gaps.has(key))
  const actionable = pairs.filter((key) => !gaps.has(key))
  const reasons = {}
  const before = previous?.reasons ?? {}
  for (const key of actionable) reasons[key] = before[key] ?? reason
  // Keep only the entries that still describe the tree, so a rewrite cannot carry a stale
  // explanation forward: a pair that left is reported by the run as one that left.
  const tables = {}
  for (const [table, entry] of Object.entries(previous?.unscopableUntilSchema?.tables ?? {})) {
    const kept = (Array.isArray(entry?.pairs) ? entry.pairs : []).filter((key) =>
      explained.includes(key),
    )
    if (kept.length > 0) tables[table] = { reason: entry.reason, pairs: kept }
  }
  const kept = Object.values(tables).reduce((n, entry) => n + entry.pairs.length, 0)
  const otherBefore = previous?.explainedOtherwise?.pairs ?? {}
  const otherKept = {}
  for (const [pair, why] of Object.entries(otherBefore)) {
    if (explained.includes(pair)) otherKept[pair] = why
  }
  return {
    $comment:
      "Generated by `node scripts/check-row-scope.mjs --write-baseline --reason '#7089'`. The route-methods that take an object id from the path and use it as a row selector with no scope - a repository call whose signature cannot narrow by workspace or owner, or an inline `where(eq(<table>.id, id))` with no workspace predicate - when this was measured at the sha below, and that a row predicate can still fix. The check compares the SET: a pair present in the tree and absent here is a finding, even when another pair left and the number is unchanged. `reasons` records the issue each pair was accepted under. The file may only shrink. Findings that no predicate can fix, because their table has no owner column and no path to one, are not in this list: they are in `unscopableUntilSchema` with the reason per table, they are printed by the check as explained rather than counted, and the check fails if one of them stops being a finding while its entry stays.",
    measuredAt,
    count: actionable.length,
    unscoped: actionable,
    reasons,
    unscopableUntilSchema: {
      $comment:
        'Each table here has no workspace, actor, owner or creator column and no foreign key that reaches one, so there is nothing for a row predicate to compare against. Scoping these rows is a schema step (a nullable workspace_id, the marker decks and cards already carry), not a route change.',
      count: kept,
      tables,
    },
    explainedOtherwise: {
      $comment:
        "Findings where the row is real but it is not the caller's row to scope: a bearer token the route reads no session for, a shared item the route exists to install, a moderation decision, a staff-level authoring action. Each pair carries its own reason because the shape differs. The check fails if an entry here stops being a finding while it stays.",
      count: Object.keys(otherKept).length,
      pairs: otherKept,
    },
  }
}

/** The commit the tree is at, or null when it is not a git checkout. */
export function shaOf(root) {
  try {
    return execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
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
  const baselinePath = resolve(process.env.ROW_SCOPE_BASELINE ?? join(root, BASELINE_FILE))
  const baseRef = flag('--base') ?? 'origin/main'
  const writing = argv.includes('--write-baseline')
  const reason = flag('--reason')
  const sha = shaOf(root)

  if (!existsSync(join(root, HANDLER_ROOT))) {
    console.log(`row scope: no ${HANDLER_ROOT} under ${root} sha=${short(sha)}`)
    console.log('  nothing was compared: this is not a checkout of this repo')
    return 2
  }

  const scan = scanRowScope(root)
  if (scan.files === 0) {
    console.log(`row scope: the scan found no route files at sha=${short(sha)}`)
    console.log('  nothing was compared: an empty scan is not a pass')
    return 2
  }
  for (const line of scan.unjudged) console.log(`row scope: could not judge ${line}`)

  // Only the bucket that fails is baselined. A `reviewed` finding - a row selector in a file that
  // names a scope mechanism - is printed and never counted: the mechanism may be the scope or it may
  // be something else in the file, and a check cannot tell, so it does not get a veto in either
  // direction. The count of them is printed so the list going stale is visible as a number.
  const failing = scan.findings.filter((hit) => !hit.reviewed)
  const pairs = failing.map(keyOf)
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
        `row scope: ${unstated.length} pair(s) would arrive with no reason sha=${short(sha)}`,
      )
      for (const key of unstated) console.log(`  + ${key}`)
      console.log("  pass --reason '#issue' so each arrival is recorded")
      return 2
    }
    const body = baselineBody(pairs, atBase.sha ?? sha, previous, reason ?? '')
    writeFileSync(baselinePath, `${JSON.stringify(body, null, 2)}\n`)
    console.log(
      `row scope: wrote ${baselinePath} count=${body.count} measured-at=${short(body.measuredAt)}`,
    )
    for (const key of arriving) console.log(`  + ${key}   ${body.reasons[key]}`)
    for (const key of [...before].filter((k) => !pairs.includes(k)).sort()) {
      console.log(`  - ${key}   no longer a row selector without a scope`)
    }
    const explainedKept = body.unscopableUntilSchema.count
    if (explainedKept > 0) {
      console.log(`  ${explainedKept} pair(s) explained as unscopable-until-schema, not counted`)
    }
    return 0
  }

  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    console.log(`row scope: no readable baseline at ${baselinePath} sha=${short(sha)}`)
    console.log('  nothing was compared: run --write-baseline --reason once')
    return 2
  }
  if (!Array.isArray(baseline.unscoped) || baseline.unscoped.length !== baseline.count) {
    console.log(
      `row scope: baseline count=${baseline.count} does not match its list sha=${short(sha)}`,
    )
    console.log('  nothing was compared: the file has been hand edited')
    return 2
  }
  const explainedWithoutReason = explainedGaps(baseline)
  if (explainedWithoutReason.length > 0) {
    console.log(
      `row scope: ${explainedWithoutReason.length} unscopable-until-schema entr(y/ies) with no table or no reason sha=${short(sha)}`,
    )
    for (const table of explainedWithoutReason) console.log(`  ? ${table}`)
    console.log('  an explanation that names neither the table nor the reason explains nothing')
    return 1
  }
  const gapMap = explainedMap(baseline)
  const result = compare(failing, baseline)
  const detail = new Map(failing.map((hit) => [keyOf(hit), hit.detail]))
  // Printed before every verdict branch, not after them: this function used to return from four
  // places above its summary, so a red on a stale explanation printed five rows and threw away the
  // row-selector count and the unjudged count it had just measured (#7738). A gate that fails without
  // saying what it measured makes its failure look smaller than it is.
  const explainedNow = [...gapMap.entries()].filter(([key]) => pairs.includes(key))
  const schemaNow = explainedNow.filter(([, value]) => value.table !== NOT_A_ROW_SCOPE_GAP)
  const otherNow = explainedNow.filter(([, value]) => value.table === NOT_A_ROW_SCOPE_GAP)
  const explainedTables = [...new Set(schemaNow.map(([, value]) => value.table))].sort()
  console.log(
    `row scope: ${result.count} row selector(s) with no scope, baseline ${result.baselineCount}, ` +
      `${schemaNow.length} explained as unscopable-until-schema ` +
      `(${explainedTables.length} table(s): ${explainedTables.join(', ')}), ` +
      `${otherNow.length} explained as not the caller's row, ` +
      `scanned ${scan.files} route files at sha=${short(sha)}`,
  )
  for (const [key] of otherNow.sort((a, b) => a[0].localeCompare(b[0]))) console.log(`  = ${key}`)
  if (result.verdict === 'lower') {
    console.log(
      `  ${result.cleared.length} pair(s) no longer a finding: the baseline can be lowered`,
    )
    for (const key of result.cleared) console.log(`  - ${key}`)
  }
  const reviewed = scan.findings.length - failing.length
  console.log(
    `  ${reviewed} row selector(s) in files that name a scope mechanism were printed and not counted`,
  )
  if (scan.unjudged.length > 0) {
    console.log(
      `  ${scan.unjudged.length} call(s) could not be judged (printed above), not counted`,
    )
  }
  const staleExplained = [...gapMap.keys()].filter((key) => !pairs.includes(key)).sort()
  if (staleExplained.length > 0) {
    console.log(
      `row scope: ${staleExplained.length} explained row(s) are no longer findings sha=${short(sha)}`,
    )
    for (const key of staleExplained) {
      console.log(`  - ${key}   ${gapMap.get(key).table}: remove the entry, it is fixed or gone`)
    }
    console.log('  an explanation that outlives its finding is a number nobody can trust')
    return 1
  }
  const gaps = reasonGaps(baseline)
  if (gaps.length > 0) {
    console.log(`row scope: ${gaps.length} baseline row(s) with no reason sha=${short(sha)}`)
    for (const key of gaps) console.log(`  ? ${key}`)
    return 1
  }
  const growth = baselineGrowth(baseline, atBase.baseline)
  if (growth.grew.length > 0) {
    console.log(
      `row scope: the baseline grew by ${growth.grew.length} pair(s) against ${short(atBase.sha)} sha=${short(sha)}`,
    )
    for (const key of growth.grew) console.log(`  + ${key}`)
    console.log('  a baseline may only shrink: scope the route, or fix the finding')
    return 1
  }

  if (result.verdict === 'added') {
    console.log(
      `row scope: ${result.added.length} route-method(s) select a row by an id from the path with no scope sha=${short(sha)}`,
    )
    for (const key of result.added) {
      console.log(`  + ${key}`)
      for (const line of detail.get(key) ?? []) console.log(`      ${line}`)
    }
    console.log(
      '  a repository call whose signature cannot scope, or an inline where(eq(<table>.id, id)):',
    )
    console.log(
      '  pass a scope, add a workspace/owner predicate, or give the callee the scope it needs',
    )
    return 1
  }
  // A call this gate could not judge is not a pass (#7560). Every finding and baseline error above
  // returns 1 first, so a red stays the loudest thing the run prints and only a run with no finding
  // and an unjudged call is the could-not-run. `verdictFor` is that whole decision, kept pure so a
  // test can assert it.
  return verdictFor({ unjudged: scan.unjudged.length })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main()
}
