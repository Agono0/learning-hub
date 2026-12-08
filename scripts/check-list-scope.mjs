#!/usr/bin/env node
/**
 * Fail when a list route threads a scope into a repository function that never spends it (#7089).
 *
 * `check-row-scope.mjs` reads handlers that take an id from the address, so a list route is outside
 * it: a list that forgets its workspace returns every workspace's rows and no gate sees it. The rule
 * this check enforces is the one that came out of `updateNote`: a scope argument is not the same
 * thing as a scope used. A repository function that receives a workspace or an actor and never puts
 * it in a `where` - not directly, not by forwarding it to another function that does - answers with
 * rows it never filtered.
 *
 * What it does not do: it does not judge a route whose repository function takes no scope at all
 * (291 of the 399 list routes that read a table today). Those are the install-level families, and a
 * table with no owner column cannot be scoped by a predicate; they are measured and printed as a
 * number, never counted as this check's findings, because a number nobody can move is not a gate.
 *
 *   node scripts/check-list-scope.mjs
 *   node scripts/check-list-scope.mjs --root <checkout>
 *   node scripts/check-list-scope.mjs --write-baseline --reason '#7089'
 *   LIST_SCOPE_BASELINE=<path> node scripts/check-list-scope.mjs
 *
 * Exit codes are this repo's convention: 0 pass, 1 finding, 2 could not run.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)
export const BASELINE_FILE = 'scripts/list-scope-baseline.json'
const HANDLER_ROOT = 'apps/web/src/server/handlers'
const DB_MODULE = /^@learning-hub\/db|^@\/lib\/db|\/repos\/|-store$|\/store$/

/** A parameter that names a workspace or an actor: what a scope looks like. */
const SCOPE_PARAM = /\b(workspaceId|scope|actorId|Scope)\b/
/** The ways a scope is spent: a predicate on the column, or a null check for the install's own rows. */
const SPENT =
  /(?:eq|ne|inArray|isNull|isNotNull)\(\s*[\w.]*\b(?:workspaceId|actorId)\b|(?:workspace_id|actor_id)\s*=\s*\?|\.\s*where\s*\(/

const sourceFiles = (root) => {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      const st = statSync(full)
      if (st.isDirectory()) {
        if (name === 'node_modules' || name === '.git') continue
        walk(full)
      } else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out.push(full)
    }
  }
  for (const base of ['packages/db/src', 'packages/core/src', 'apps/web/src']) {
    const dir = join(root, base)
    if (existsSync(dir)) walk(dir)
  }
  return out
}

/** The parameter list and body of an exported function, or null when it is not in the tree. */
export function functionBody(sources, name, localText = '') {
  // A local helper is not exported, and a repository is written out of them: `listStoredPageTrash`
  // spends its workspace by handing it to `listPageTrash`, which lives in the same file. Searching
  // only exports would call every one of those an unspent scope.
  const local = new RegExp(
    `(?:^|\\n)\\s*(?:export\\s+)?(?:async\\s+)?function\\s+${name}\\s*\\(`,
  ).exec(localText)
  if (local) {
    const open = localText.indexOf('(', local.index)
    let depth = 0
    let close = open
    for (let i = open; i < localText.length; i++) {
      if (localText[i] === '(') depth++
      else if (localText[i] === ')') {
        depth--
        if (depth === 0) {
          close = i
          break
        }
      }
    }
    const next = localText.indexOf('\nfunction ', close)
    return {
      file: '<local>',
      params: localText.slice(open + 1, close),
      body: localText.slice(close, next > 0 ? next : localText.length),
    }
  }
  const re = new RegExp(`export\\s+(?:async\\s+)?function\\s+${name}\\s*\\(`)
  for (const [file, text] of sources) {
    const m = re.exec(text)
    if (!m) continue
    const open = text.indexOf('(', m.index)
    let depth = 0
    let close = open
    for (let i = open; i < text.length; i++) {
      if (text[i] === '(') depth++
      else if (text[i] === ')') {
        depth--
        if (depth === 0) {
          close = i
          break
        }
      }
    }
    const next = text.indexOf('\nexport ', close)
    return {
      file,
      params: text.slice(open + 1, close),
      body: text.slice(close, next > 0 ? next : text.length),
    }
  }
  return null
}

/** The scope parameter names a function declares. */
export function scopeParams(params) {
  return params
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith('{'))
    .map((part) => part.split(':')[0].trim())
    .filter((name) => SCOPE_PARAM.test(name))
}

/**
 * Whether the body spends a scope, directly or by handing it to a function that does.
 *
 * One hop, because that is how these repositories are written: `actorPreferenceValues(actorId)` reads
 * through `readActorPreferences(actorId)`, and a check that stopped at the first body would call that
 * an unspent scope. A hop that cannot be resolved is reported rather than assumed either way.
 */
export function spendsScope(sources, params, body, seen = new Set(), localText = '') {
  if (SPENT.test(body)) return { spent: true }
  const declared = scopeParams(params)
  if (declared.length === 0) return { spent: false, unresolved: true }
  for (const name of declared) {
    const pattern = new RegExp(`\\b([A-Za-z_]\\w*)\\s*\\(\\s*(?:[^)]*\\b${name}\\b[^)]*)\\)`, 'g')
    let followed = 0
    let forwarded
    while ((forwarded = pattern.exec(body))) {
      const callee = forwarded[1]
      if (seen.has(callee)) continue
      seen.add(callee)
      const next = functionBody(sources, callee, localText)
      // A callee the tree does not declare is reported, not assumed either way: a guard in another
      // package that spends the scope is the common case, and guessing here would be a false finding.
      if (!next) return { spent: false, unresolved: true }
      followed++
      if (spendsScope(sources, next.params, next.body, seen, localText).spent)
        return { spent: true }
    }
    // The scope left this body in a call this check could follow, and the call below it never showed
    // a predicate it can read (a raw-SQL builder, a map of pages). That is a parser limit, not a
    // finding: it is reported as unjudged so a reader can check it by hand.
    if (followed > 0) return { spent: false, unresolved: true }
  }
  return { spent: false }
}

/** The db/repository functions a handler body calls, from its imports. */
export function calleesOf(text, body) {
  const out = new Set()
  const re = /import\s*\{([^}]*)\}\s*from\s*'([^']*)'/g
  let m
  while ((m = re.exec(text))) {
    if (!DB_MODULE.test(m[2])) continue
    for (const part of m[1].split(',')) {
      const name = part.split(' as ').pop().trim()
      if (name && new RegExp(`\\b${name}\\s*\\(`).test(body)) out.add(name)
    }
  }
  return [...out].sort()
}

/** Every finding in a tree: a list route whose callee takes a scope it never spends. */
export function scanListScope(root) {
  const sources = sourceFiles(root).map((file) => [file, readFileSync(file, 'utf8')])
  const findings = []
  const unjudged = []
  let routes = 0
  let unscoped = 0
  const handlers = join(root, HANDLER_ROOT)
  if (!existsSync(handlers)) return { routes: 0, findings, unscoped }
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) {
        walk(full)
        continue
      }
      if (name !== 'route.ts') continue
      const route = '/' + relative(handlers, dir).split('\\').join('/')
      if (route.includes('[')) continue
      const text = readFileSync(full, 'utf8')
      const start = text.indexOf('export const GET')
      if (start < 0) continue
      const next = text.indexOf('\nexport ', start + 10)
      const body = text.slice(start, next > 0 ? next : text.length)
      const callees = calleesOf(text, body)
      if (callees.length === 0) continue
      routes++
      for (const callee of callees) {
        const found = functionBody(sources, callee)
        if (!found) continue
        const declared = scopeParams(found.params)
        if (declared.length === 0) {
          unscoped++
          continue
        }
        // A function that reads no table cannot leak a row: a guard that happens to take a scope is
        // not a list selector, and counting it would be the noise that makes a baseline meaningless.
        if (!/\.(?:from|select|get|all|run)\(/.test(found.body)) continue
        const result = spendsScope(
          sources,
          found.params,
          found.body,
          new Set(),
          readFileSync(found.file, 'utf8'),
        )
        if (result.spent) continue
        if (result.unresolved) unjudged.push(`${route} ${callee}`)
        else findings.push({ route, callee, param: declared[0] })
      }
    }
  }
  walk(handlers)
  findings.sort((a, b) => a.route.localeCompare(b.route) || a.callee.localeCompare(b.callee))
  return { routes, findings, unjudged: unjudged.sort(), unscoped }
}

const keyOf = (hit) => `${hit.route} ${hit.callee}`
const short = (sha) => (sha ? sha.slice(0, 9) : 'unknown')

export function compare(current, baseline) {
  const now = current.map(keyOf)
  const before = Array.isArray(baseline?.unspent) ? baseline.unspent.slice() : []
  const nowSet = new Set(now)
  const beforeSet = new Set(before)
  const added = now.filter((key) => !beforeSet.has(key)).sort()
  const cleared = before.filter((key) => !nowSet.has(key)).sort()
  return {
    count: now.length,
    baselineCount: baseline?.count,
    added,
    cleared,
    verdict: added.length > 0 ? 'added' : cleared.length > 0 ? 'lower' : 'level',
  }
}

export function baselinePairs(baseline) {
  return Array.isArray(baseline?.unspent) ? baseline.unspent.slice() : []
}

export function baselineBody(pairs, measuredAt, previous, reason) {
  const reasons = {}
  const before = previous?.reasons ?? {}
  for (const key of pairs) reasons[key] = before[key] ?? reason
  return {
    $comment:
      "Generated by `node scripts/check-list-scope.mjs --write-baseline --reason '#7089'`. The list routes that pass a workspace or an actor to a repository function whose body never puts it in a predicate, directly or through one forwarded call - the `updateNote` rule that a scope argument is not a scope used. The check compares the SET, so a swap at the same count is a finding, and the file may only shrink. Routes whose repository function takes no scope at all are measured and printed, never counted here.",
    measuredAt,
    count: pairs.length,
    unspent: pairs,
    reasons,
  }
}

function main() {
  const argv = process.argv.slice(2)
  const flag = (name) => {
    const at = argv.indexOf(name)
    return at >= 0 ? (argv[at + 1] ?? '') : null
  }
  const root = resolve(flag('--root') ?? process.env.LH_GATE_ROOT ?? REPO_ROOT)
  const baselinePath = resolve(process.env.LIST_SCOPE_BASELINE ?? join(root, BASELINE_FILE))
  const writing = argv.includes('--write-baseline')
  const reason = flag('--reason')
  const sha = (() => {
    try {
      return execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
    } catch {
      return null
    }
  })()

  const scan = scanListScope(root)
  if (scan.routes === 0) {
    console.log(`list scope: no list route calling a repository was found under ${root}`)
    console.log('  nothing was compared: an empty scan is not a pass')
    return 2
  }
  for (const line of scan.unjudged) console.log(`list scope: could not judge ${line}`)
  const pairs = scan.findings.map(keyOf)

  if (writing) {
    const previous = existsSync(baselinePath)
      ? JSON.parse(readFileSync(baselinePath, 'utf8'))
      : { unspent: [], reasons: {} }
    const before = new Set(baselinePairs(previous))
    const arriving = pairs.filter((key) => !before.has(key))
    const unstated = arriving.filter((key) => (previous?.reasons ?? {})[key] === undefined)
    if (unstated.length > 0 && (reason === null || reason.trim() === '')) {
      console.log(`list scope: ${unstated.length} pair(s) would arrive with no reason`)
      for (const key of unstated) console.log(`  + ${key}`)
      console.log("  pass --reason '#issue' so each arrival is recorded")
      return 2
    }
    const body = baselineBody(pairs, sha, previous, reason ?? '')
    writeFileSync(baselinePath, `${JSON.stringify(body, null, 2)}\n`)
    console.log(`list scope: wrote ${baselinePath} count=${body.count} measured-at=${short(sha)}`)
    return 0
  }

  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    console.log(`list scope: no readable baseline at ${baselinePath}`)
    console.log('  nothing was compared: run --write-baseline --reason once')
    return 2
  }
  if (!Array.isArray(baseline.unspent) || baseline.unspent.length !== baseline.count) {
    console.log(`list scope: baseline count=${baseline.count} does not match its list`)
    console.log('  nothing was compared: the file has been hand edited')
    return 2
  }
  // A call the scan cannot resolve is not a pass, and it is not a finding about the route either:
  // it is a question the check could not answer. So it is named here, one row per call, with the
  // reading that says the scope does reach a predicate - and any call that is not named fails, and a
  // name that stops matching a call fails too. A seeded allowlist would hide the next one; two rows
  // with their reasons is a sentence a reader can check (#7561).
  const allowedUnjudged = baseline?.unjudged ?? {}
  const unjudgedNow = new Set(scan.unjudged)
  const unjudgedUnexpected = [...unjudgedNow].filter((line) => !(line in allowedUnjudged)).sort()
  const unjudgedStale = Object.keys(allowedUnjudged).filter((line) => !unjudgedNow.has(line)).sort()
  if (unjudgedUnexpected.length > 0 || unjudgedStale.length > 0) {
    if (unjudgedUnexpected.length > 0) {
      console.log(
        `list scope: ${unjudgedUnexpected.length} route(s) this check could not judge sha=${short(sha)}`,
      )
      for (const line of unjudgedUnexpected) console.log(`  ? ${line}`)
      console.log(
        '  a call it cannot resolve is not a pass: make it judgeable, or name it in the baseline with the reading that says the scope reaches a predicate',
      )
    }
    if (unjudgedStale.length > 0) {
      console.log(
        `list scope: ${unjudgedStale.length} baseline unjudged entr(y/ies) no longer match a call sha=${short(sha)}`,
      )
      for (const line of unjudgedStale) console.log(`  - ${line}`)
      console.log('  a reading that outlives its call is a number nobody can trust')
    }
    return 1
  }

  const result = compare(scan.findings, baseline)
  // Printed before the verdict branch: a gate that fails without saying what it measured makes its
  // failure look smaller than it is, and the added-callee branch used to return above this line.
  console.log(
    `list scope: ${result.count} callee(s) take a scope and never spend it, baseline ${result.baselineCount}, ` +
      `${scan.unscoped} callee(s) in list routes take no scope at all (measured, not counted), ` +
      `scanned ${scan.routes} list routes at sha=${short(sha)}`,
  )
  if (result.verdict === 'lower') {
    console.log(
      `  ${result.cleared.length} pair(s) no longer a finding: the baseline can be lowered`,
    )
    for (const key of result.cleared) console.log(`  - ${key}`)
  }
  if (result.verdict === 'added') {
    console.log(
      `list scope: ${result.added.length} callee(s) take a scope and never spend it sha=${short(sha)}`,
    )
    for (const key of result.added) console.log(`  + ${key}`)
    console.log(
      '  put the scope in the where clause, or stop passing it and say why the rows are shared',
    )
    return 1
  }
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main()
}
