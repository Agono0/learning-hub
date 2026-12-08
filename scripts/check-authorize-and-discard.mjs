#!/usr/bin/env node
/**
 * A handler that authorizes a caller and then throws the caller away (#7637). Run via
 * `node scripts/check-authorize-and-discard.mjs`.
 *
 * The defect this looks for is not "the handler forgot to gate". The gate is there and it refuses an
 * anonymous caller; the problem is that its return value was never bound to anything, so the request
 * is authenticated and the data is not scoped. The call site looks correct, which is why four of these
 * were found by reading handlers and by nothing else.
 *
 * ## The rule, and the two halves of it
 *
 * A finding is a handler in `apps/web/src/server/handlers` where BOTH hold:
 *
 *   1. a gate call that resolves a principal - `requirePrincipal`, `courseActor`, `examRequest` -
 *      appears only as an expression statement, and the file never binds the value it returns; and
 *   2. the handler queries the database directly: `db.select`, `db.insert`, `db.update` or
 *      `db.delete`.
 *
 * The second half is what makes this a gate rather than a census. Measured on 2026-12-08 at
 * `7153287e6`, half one alone matches 406 of the 1,165 handlers, because "gate, then take the
 * workspace id out of the request" is a deliberate pattern in this codebase and a bare gate call is
 * not by itself a defect. With half two, the same tree has 7. The first four defects #7637 lists are
 * all inside that 7.
 *
 * What half two deliberately leaves out: the issue also counts "calls a repo function". Nearly every
 * handler calls one, so that clause adds no signal here, and the repo half of the defect is already a
 * compile error wherever the repo takes a `ContentScope` first argument - which is the durable rule
 * the issue asks for and the typechecker's job, not this script's.
 *
 * ## The three shapes it clears (#7637)
 *
 * A file that would otherwise be a finding is cleared when it shows one of these, because each is the
 * fixed shape rather than a discarded principal. Every one was added with a handler that proves it,
 * and the scan prints which clearance fired so the drop is visible rather than silent.
 *
 * 1. **A scope helper that resolves the caller itself.** `pageScope(req, need)` calls `requirePrincipal`
 *    inside and returns the workspace; a bare gate beside it is redundant, not discarded. Proved by
 *    `pages/learning-path`, which reads `skills` filtered by the workspace `pageScope` returns.
 * 2. **A scope resolved from the bound principal.** `writeScope(principal)`, `readScope(principal)`,
 *    `ownerSeat(principal)` and the `inCallerWorkspace`/`inCurriculumWorkspace` predicates are how every
 *    scoped read on this tree narrows. Proved by `curriculum/skills`, which binds the principal and
 *    passes `inCurriculumWorkspace(..., writeScope(principal).workspaceId)` into each read.
 * 3. **A read of an install singleton.** `user_settings` is one row by design, so there is no scope to
 *    narrow it to and a handler whose every direct query is that table is not a finding. Proved by
 *    `capture/settings/export`, `onboarding/detox` and `settings/capacity`, which read and update that
 *    one row and nothing else.
 *
 * What stays a finding is the defect the gate was built for: a handler that gates, queries a table that
 * carries `workspace_id` or an owner, and passes neither. `streaks` (`streaks`, `xpEvents`) and
 * `reports/[id]/dismiss` (`cardReports`) are that shape today and are still in the baseline.
 *
 * ## What this cannot see, so nobody reads a pass as proof
 *
 * - A gate reached through a helper: `withOwnerRoute(req, handler)` where the helper calls
 *   `requirePrincipal` inside. The call is not in the file, so the file is not a finding.
 * - A principal bound and then not used: `const principal = requirePrincipal(req)` followed by an
 *   unfiltered read. Lint's unused-variable rule and the typechecker are the gates for that, and this
 *   one is blind to it by construction.
 * - A read that is scoped to a workspace id taken from the request rather than from the principal.
 *   That is often correct, and judging it needs a read of the handler, not a scan.
 * - The clearances are per file, like the finding is. A file that scopes one method with a helper and
 *   leaves another method unscoped is cleared, and finding that needs a read of the handler. That is
 *   the price of a scan that has to stay cheap enough to run on every change.
 *
 * ## Baseline
 *
 * `scripts/authorize-and-discard-baseline.json` holds the findings that exist today, each with the
 * reason it is accepted. The check fails on a finding that is not in it (a new one) and on an entry
 * whose file no longer has a finding (a stale one), so the file can only shrink honestly. The
 * baseline's `rule` field says what may be added to it.
 *
 * Exit codes: 0 clean, 1 a finding (new or stale), 2 the scan could not run.
 *
 * `LH_GATE_ROOT` points the scan at another tree, which is how
 * `scripts/check-authorize-and-discard.test.mjs` plants a bare gate in a scratch copy.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : resolve(HERE, '..')
const HANDLERS = join(ROOT, 'apps/web/src/server/handlers')
const BASELINE = join(ROOT, 'scripts/authorize-and-discard-baseline.json')

/** The calls that resolve a principal. A guard that returns nothing to bind is not one of these. */
const GATES = ['requirePrincipal', 'courseActor', 'examRequest']
/** A direct table access. Repo calls are deliberately out; see the header. */
const DB_QUERY = /\bdb\s*\.\s*(select|insert|update|delete)\s*\(/g
/**
 * Calls that resolve a scope rather than discarding the principal: the first three take the principal
 * (or the request, which they gate themselves) and the last two are the predicates every scoped read
 * on this tree narrows with. A file that calls one of these is the fixed shape, not the defect.
 */
const SCOPE_HELPERS = [
  'pageScope',
  'writeScope',
  'readScope',
  'ownerSeat',
  'seatActor',
  'inCallerWorkspace',
  'inCurriculumWorkspace',
  'inReadScope',
  'contentScope',
]
/** Tables that hold exactly one row for the install, so there is no scope to narrow them to. */
const SINGLETON_TABLES = ['userSettings']

function filesUnder(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) out.push(...filesUnder(path))
    else if (name.endsWith('.ts') && !name.endsWith('.d.ts')) out.push(path)
  }
  return out
}

/** How many times each gate is called at all, and how many of those are expression statements. */
function gateCalls(text, gate) {
  const all = text.match(new RegExp(`\\b${gate}\\s*\\(`, 'g')) ?? []
  const bare = text.match(new RegExp(`^[ \\t]*${gate}\\s*\\(`, 'gm')) ?? []
  return { all: all.length, bare: bare.length }
}

/**
 * Why this file is not a finding, or null when it is one.
 *
 * The singleton rule is tried first because it is the narrower statement: a file whose every direct
 * query reads one row has nothing to scope. The helper rule is the wider one and comes second.
 */
function clearanceOf(text) {
  const tables = [...text.matchAll(/\.from\(\s*([A-Za-z_$][\w$]*)\s*\)/g)].map((m) => m[1])
  if (tables.length > 0 && tables.every((t) => SINGLETON_TABLES.includes(t))) {
    return { kind: 'install-singleton', detail: [...new Set(tables)].join(', ') }
  }
  const helpers = SCOPE_HELPERS.filter((h) => new RegExp(`\\b${h}\\s*\\(`).test(text))
  if (helpers.length > 0) return { kind: 'scope-helper', detail: helpers.join(', ') }
  return null
}

export function scan(root = ROOT) {
  const handlers = join(root, 'apps/web/src/server/handlers')
  if (!existsSync(handlers)) {
    throw new Error(`no handlers directory at ${handlers}`)
  }
  const findings = []
  const cleared = []
  let scanned = 0
  for (const file of filesUnder(handlers)) {
    scanned += 1
    const text = readFileSync(file, 'utf8')
    const rel = relative(root, file)
    const discarded = GATES.filter((gate) => {
      const { all, bare } = gateCalls(text, gate)
      // Only an expression statement: every call in the file is bare, so nothing ever bound it.
      return bare > 0 && all === bare
    })
    if (discarded.length === 0) continue
    const queries = text.match(DB_QUERY) ?? []
    if (queries.length === 0) continue
    const clearance = clearanceOf(text)
    if (clearance !== null) {
      cleared.push({ file: rel, gates: discarded, queries: queries.length, ...clearance })
      continue
    }
    findings.push({
      file: rel,
      gates: discarded,
      queries: queries.length,
      line: text.split('\n').findIndex((l) => new RegExp(`^[ \\t]*(${discarded.join('|')})\\s*\\(`).test(l)) + 1,
    })
  }
  findings.sort((a, b) => a.file.localeCompare(b.file))
  cleared.sort((a, b) => a.file.localeCompare(b.file))
  return { scanned, findings, cleared }
}

function loadBaseline() {
  if (!existsSync(BASELINE)) return { rule: '', entries: [] }
  const parsed = JSON.parse(readFileSync(BASELINE, 'utf8'))
  return { rule: parsed.rule ?? '', entries: parsed.entries ?? [] }
}

function main() {
  let result
  try {
    result = scan(ROOT)
  } catch (err) {
    console.error(`check-authorize-and-discard: ${err.message}`)
    process.exit(2)
  }
  const { scanned, findings, cleared } = result
  const { entries } = loadBaseline()
  const accepted = new Map(entries.map((e) => [e.file, e]))
  const current = new Set(findings.map((f) => f.file))

  const fresh = findings.filter((f) => !accepted.has(f.file))
  const stale = entries.filter((e) => !current.has(e.file))

  for (const f of fresh) {
    console.log(
      `${f.file}:${f.line} authorizes and discards: ${f.gates.join(', ')} is called as a statement and ` +
        `the principal is never bound, and the handler runs ${f.queries} direct quer${f.queries === 1 ? 'y' : 'ies'}`,
    )
  }
  for (const e of stale) {
    console.log(`${e.file}: baseline entry is stale, the handler no longer has a finding - remove the entry`)
  }
  for (const c of cleared) {
    console.log(`${c.file}: cleared by ${c.kind} (${c.detail}), not a discarded principal`)
  }

  console.log(
    `check-authorize-and-discard: ${scanned} handlers, ${findings.length} finding(s), ` +
      `${cleared.length} cleared by a known shape, ` +
      `${entries.length} accepted in the baseline, ${fresh.length} new, ${stale.length} stale`,
  )
  if (fresh.length || stale.length) process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
