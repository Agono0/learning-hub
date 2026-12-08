#!/usr/bin/env node
/**
 * check-route-bytes.mjs — what each route loads before the person asks for anything, measured
 * without a production build.
 *
 * Why this exists. `check-perf-budget.mjs` answers "is a heavy package reachable from a page", and
 * it exits 0 on 211 pages because it only knows the packages in `heavy-modules.json` and it cannot
 * see a byte. `check-bundle-budget.mjs` reads real first-load bytes, but only out of
 * `apps/web/.next/app-build-manifest.json`, which needs `next build` — and `next build` does not
 * complete on a 2 GB box (measured: killed by the OOM killer at ~1.76 GB peak, twice, in "Creating
 * an optimized production build"), while CI builds on main only. So the branch where a regression is
 * introduced is the branch where nothing measures it.
 *
 * What this does instead. It bundles every page entry with esbuild — the bundler is already in the
 * tree — with the app's own tsconfig paths, code splitting on, minified, and sums the bytes of the
 * entry chunk plus every chunk it imports. That is a static upper bound on first-load JS: esbuild
 * does not know about `'use client'` boundaries or React Server Components, so a route that imports
 * a client barrel can look heavier here than Turbopack will make it. An upper bound is the right
 * shape for a ratchet: it can over-report, it cannot miss a new eager import.
 *
 * Read the ceiling with that in mind: if this instrument over-counts (zod's 64 locale tables, 258 KB,
 * and the core barrel's namespace objects are suspected, see
 * docs/perf/route-bytes-findings-and-catalog-split.md), the new-route ceiling and every baseline
 * derived from it are in inflated units, so the gate may have passed things it should not have. A
 * real `next build` on a bigger box is what settles it.
 *
 * It is NOT a budget claim. Never quote a number from this file as "first-load JS in the browser";
 * quote it as "esbuild static eager-reach, an upper bound". The real budget stays
 * `check-bundle-budget.mjs`, on a box where the build fits.
 *
 * What a per-route number is not. All 295 pages are bundled in one build, so esbuild decides what
 * shares a chunk with what, and a route's figure includes every chunk its entry imports - including
 * one it shares with an unrelated page. Measured on 62f6e97f: /elaborative-interrogation is 1088925 B
 * with 95 zod modules in one of its 54 chunks, while the same page bundled alone is 3405 modules
 * with no zod importer at all. The bytes are real; the attribution to that page is not. A route can
 * jump because another page changed how the chunks grouped.
 *
 * So read a jump as a question, not a verdict: bundle that route alone (the same `bundleOptions`,
 * one entry) and check whether the module that grew is in its own graph. If it is not, the row is
 * grouping and it does not belong in a baseline refresh. What this gate is honestly good at is
 * catching a route that moves relative to itself; what it has never been is a description of a
 * visitor's download.
 *
 * Which number is enforced. The budget and the ratchet are per-route first-load: the route's entry
 * chunk plus every chunk it imports, the quantity a person waits on when they open that route. The
 * shell entry (`app/layout.tsx` -> `AppShell`) is measured the same way when this script is pointed
 * at it, and that figure is a diagnostic subset of the per-route number, not a second budget: it
 * says what the layout forces onto every route, not what any one route costs.
 *
 * Determinism. Same esbuild version, same config, same tree → same bytes. The baseline records the
 * esbuild version it was written with; a version bump is a deliberate re-baseline, not a silent one.
 *
 *   node scripts/check-route-bytes.mjs                    # report, exit 0
 *   node scripts/check-route-bytes.mjs --strict           # exit 1 on a regression against the baseline
 *   node scripts/check-route-bytes.mjs --write-baseline   # accept today's numbers
 *   node scripts/check-route-bytes.mjs --write-total      # pin the tree total (kept by --write-baseline)
 *   node scripts/check-route-bytes.mjs --top 20 --json
 *
 * Tolerance. A route fails when it grows by more than ROUTE_BYTES_TOLERANCE_PCT percent (default 2)
 * AND more than ROUTE_BYTES_TOLERANCE_KB kilobytes (default 8). Both must be exceeded, so a tiny
 * route does not fail on a rounding-level change and a big route cannot absorb a real import. A new
 * route is held to the median of the measured routes plus the same percent tolerance, so a page
 * cannot arrive already heavy without someone writing the number down; ROUTE_BYTES_NEW_ROUTE_KB
 * overrides that with an absolute ceiling.
 *
 * The total is a second assertion, because the per-route one is per route and per instant: a band of
 * a few KB landing in a shared eager graph is under 2% and under 8 KB every single commit, and the
 * tree ends up tens of MB heavier with no commit ever red (#3987). The sum of the measured routes
 * fails when it grows by more than ROUTE_BYTES_TOTAL_PCT percent (default 1) AND more than
 * ROUTE_BYTES_TOTAL_KB kilobytes (default 512) over the sum the baseline records for the same
 * routes, and while the total sits over, the per-route allowance above shrinks toward zero in
 * proportion. The total is summed from the committed baseline's own rows, so this needs no second
 * recorded file, and a failure leads with the total and the count of routes over rather than with
 * the first route past its own row.
 */
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  existsSync,
  rmSync,
} from 'node:fs'
import { RESOLVE_EXTENSIONS } from '../apps/web/render-preview/bundle-contract.mjs'
import { execFileSync } from 'node:child_process'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Where the script measures. The repo, unless ROUTE_BYTES_ROOT names a fixture tree.
 *
 * The override exists for one reason: a gate nobody has seen fail is a gate nobody should trust, and
 * the only honest way to see this one fail is to point it at a tree where a route really is too big.
 * Every path below derives from ROOT, so a fixture needs nothing but `apps/web/app` and a
 * `tsconfig.json`. Unset, the value is exactly the repo root it always was.
 */
const ROOT = process.env.ROUTE_BYTES_ROOT
  ? resolve(process.env.ROUTE_BYTES_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WEB = join(ROOT, 'apps/web')
const APP = join(WEB, 'app')
const BASELINE = join(ROOT, 'scripts/route-bytes-baseline.json')
/** What each route cost before #3544, the number an accepted entry's removal rule points at. */
const PRE_3544 = join(ROOT, 'scripts/route-bytes-pre-3544.json')
const ENTRY_DIR = join(WEB, '.next-route-bytes')
const OUT_DIR = join(ENTRY_DIR, 'out')

/** Server-only files never reach a browser bundle, so they are not entries. */
const SERVER_ONLY = [
  /\/app\/.*\/route\.ts$/,
  /\/src\/server\//,
  /\/src\/instrumentation\.ts$/,
  /\.server\.ts$/,
]

/**
 * How many routes may sit in the baseline's `accepted` map at once.
 *
 * Zero. The two entries that held it at two (/courses/course/progress and /notes/graph/history)
 * carried the catalog tail and were to come off when the i18n split landed; the split has landed
 * (the registry loads English core, the active locale and each surface's own lanes), so they are
 * gone. An accepted map that grows is a re-baseline with extra steps: each entry is a route nobody
 * has to fix. A route that needs a waiver again is a decision to raise this constant in the same
 * PR, with the reason beside it, not a line added to the baseline. The count prints on every run.
 */
export const ACCEPTED_CAP = 25
// TEMPORARY. #3544 accepts 25 routes that grew by eager English catalogs, each named in the
// baseline's `accepted` map with its bytes and a removal pointing at #3627 (per-surface subset
// catalogs). This constant MUST return to 0 in the PR that lands #3627.

/** Route path a page file serves, with route groups removed and dynamic segments kept. */
export function routePathOf(pageFile, appDir = APP) {
  const relPath = relative(appDir, pageFile).split(sep).join('/')
  const segments = relPath
    .replace(/\/?page\.tsx$/, '')
    .split('/')
    .filter((segment) => segment && !(segment.startsWith('(') && segment.endsWith(')')))
  return `/${segments.join('/')}`.replace(/\/$/, '') || '/'
}

/** Every page under app/, minus server-only files. */
export function pageFiles(appDir = APP) {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name.startsWith('.')) continue
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name === 'page.tsx' && !SERVER_ONLY.some((re) => re.test(path))) out.push(path)
    }
  }
  walk(appDir)
  return out.sort()
}

/** Bytes of an output chunk plus every chunk it imports, each counted once. */
export function firstLoadBytes(startPath, outputs, base = WEB) {
  const byPath = new Map(Object.entries(outputs).map(([key, value]) => [resolve(base, key), value]))
  const seen = new Set()
  const queue = [startPath]
  let bytes = 0
  while (queue.length) {
    const current = queue.shift()
    if (seen.has(current)) continue
    seen.add(current)
    const output = byPath.get(current)
    if (!output) continue
    bytes += output.bytes
    for (const imported of output.imports ?? []) {
      if (imported.kind === 'import-statement') queue.push(resolve(base, imported.path))
    }
  }
  return bytes
}

/** Packages a route pulls, heaviest first, keyed by the package that owns each input file. */
export function packageBreakdown(startPath, outputs, base = WEB) {
  const byPath = new Map(Object.entries(outputs).map(([key, value]) => [resolve(base, key), value]))
  const seen = new Set()
  const queue = [startPath]
  const packages = {}
  while (queue.length) {
    const current = queue.shift()
    if (seen.has(current)) continue
    seen.add(current)
    const output = byPath.get(current)
    if (!output) continue
    for (const [input, meta] of Object.entries(output.inputs ?? {})) {
      const match = input.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)
      const key = match
        ? match[1]
        : input.includes('packages/core')
          ? '@learning-hub/core'
          : input.includes('packages/db')
            ? '@learning-hub/db'
            : input.includes('packages/ai-adapters')
              ? '@learning-hub/ai-adapters'
              : 'app'
      packages[key] = (packages[key] ?? 0) + meta.bytesInOutput
    }
    for (const imported of output.imports ?? []) {
      if (imported.kind === 'import-statement') queue.push(resolve(base, imported.path))
    }
  }
  return Object.entries(packages).sort((a, b) => b[1] - a[1])
}

/**
 * A baseline that has lost its routes fails every route as "new" and reads as a hundred regressions
 * (scripts/route-bytes-baseline.json went from 253 routes to none in one commit, #1922, and the gate
 * failed everywhere for a day and a half without anyone seeing why). Two guards, both loud, both with
 * the counts:
 *  - coverage: a tree that measures MIN_ROWS or more routes needs a baseline that records at least
 *    half of them;
 *  - shrink: against the baseline on the base branch, no more than MAX_DROPPED routes that still exist
 *    in the tree may disappear from it in one change. A route deleted from the tree may;
 *  - unrecorded: no more than MAX_DROPPED routes the tree measures may have no entry at all, whether
 *    in `routes` or in `accepted`. This one needs no git and no base branch, which is what makes it
 *    the guard that still works after the wipe has merged (issue #5161): the shrink guard compares
 *    against `origin/main`, so once a wipe lands on main the base is the wiped file and nothing is
 *    missing. Coverage alone left the same hole from the other side - it fires below half the routes,
 *    so a 253-route baseline cut to 127 passed. An unrecorded route is a route with no budget, and
 *    five of those in one change is the tolerance the shrink guard already uses.
 */
/**
 * Whether the shrink guard could run at all. It compares against the base branch's baseline, so a
 * detached HEAD or a shallow clone without `origin/main` leaves it with nothing to compare, and the
 * old code skipped it silently (#5161, hole 2). A guard that did not run is reported as not-run and
 * the check exits 3: the unrecorded guard still covers the wipe case without a base branch, but a
 * green line for a run where a third of the check was absent is the thing this repository keeps
 * having to fix.
 */
export const shrinkGuardNotRun = (previousRoutes) => previousRoutes === null

/**
 * The exit code a strict run reports: 1 for a failure, 3 when the only thing wrong is that the shrink
 * guard could not run, 0 otherwise. Exported so the rule is testable without a build.
 */
export const exitCodeFor = (failures, shrinkNotRun) => (failures.length ? 1 : shrinkNotRun ? 3 : 0)

export const BASELINE_MIN_ROWS = 20
export const BASELINE_MIN_COVERAGE = 0.5
export const BASELINE_MAX_DROPPED = 5

/**
 * Total-drift tolerance: the sum of every measured route, against the sum the baseline records for
 * the same routes.
 *
 * The per-route tolerance below is per route and per instant, so it cannot see accumulation: a band
 * of a few KB landing in a shared eager graph, commit after commit, is under 2% and under 8 KB every
 * single time, and 251 commits later the tree is 23 MB heavier with no commit ever red (#3987). This
 * is the number that moves when that happens, and it is derived from the committed baseline rather
 * than from a second recorded file, so a per-route re-baseline does not reset it on its own: the sum
 * of the rows a re-baseline writes is the new total, and the drift shows up against it.
 */
export const TOTAL_TOLERANCE_PCT = 1
export const TOTAL_TOLERANCE_KB = 512

/**
 * How far the total sits over its recorded sum, and how much of the per-route allowance that
 * leaves.
 *
 * The measured side is the whole tree, so a route the baseline does not record still counts there:
 * the tree got heavier by the route that was added, and the total is where that shows up. The
 * recorded side is the pinned total when there is one, otherwise the sum of the rows the baseline
 * records for the routes that are still measured. An accepted route counts at its accepted bytes,
 * which is the debt the baseline states for it.
 */
export function totalDrift(
  rows,
  baseline,
  { pct = TOTAL_TOLERANCE_PCT, kb = TOTAL_TOLERANCE_KB, accepted = baseline.accepted ?? {} } = {},
) {
  let measured = 0
  let recorded = 0
  let counted = 0
  let unrecorded = 0
  for (const row of rows) {
    const was = baseline.routes?.[row.route] ?? accepted[row.route]?.bytes
    measured += row.bytes
    if (was === undefined) {
      unrecorded += 1
      continue
    }
    recorded += was
    counted += 1
  }
  // A pinned total (`--write-total`) is the whole tree's number, and a per-route re-baseline keeps
  // it: that is the point of pinning it. Without one, the recorded side is the sum of the baseline's
  // own rows, which is the same number until someone re-cuts a route.
  const pinned = typeof baseline.total?.bytes === 'number' ? baseline.total.bytes : null
  if (pinned !== null) {
    recorded = pinned
    counted = rows.length
  }
  const growth = measured - recorded
  const ratio = recorded > 0 ? growth / recorded : 0
  return {
    measured,
    recorded,
    growth,
    ratio,
    over: growth > kb * 1024 && ratio > pct / 100,
    counted,
    unrecorded,
    pinned: pinned !== null,
    pct,
    kb,
  }
}

/**
 * 0 while the total is at or under what the baseline records, rising to 1 when it reaches the total
 * tolerance. `regressions` multiplies its per-route allowance by `1 - pressure`, so the allowance
 * tightens toward zero exactly as the total approaches its own limit: while the tree sits over its
 * recorded total, a route cannot spend a fresh 2% on top of the drift that is already there.
 */
export function pressureOf(drift) {
  if (!drift || drift.recorded <= 0 || drift.ratio <= 0) return 0
  return Math.min(1, drift.ratio / (drift.pct / 100))
}

export function baselineGuards(rows, baseline, previousRoutes = null) {
  const failures = []
  const recorded = new Set(Object.keys(baseline.routes ?? {}))
  const measured = new Set(rows.map((row) => row.route))
  const coverageFailed =
    rows.length >= BASELINE_MIN_ROWS && recorded.size < rows.length * BASELINE_MIN_COVERAGE
  if (coverageFailed) {
    failures.push({
      route: 'scripts/route-bytes-baseline.json',
      kind: 'baseline-empty',
      before: recorded.size,
      after: rows.length,
    })
  }
  if (previousRoutes) {
    const dropped = previousRoutes.filter((route) => !recorded.has(route) && measured.has(route))
    if (dropped.length > BASELINE_MAX_DROPPED) {
      failures.push({
        route: 'scripts/route-bytes-baseline.json',
        kind: 'baseline-shrank',
        before: previousRoutes.length,
        after: recorded.size,
        count: dropped.length,
      })
    }
  }
  // A route with no entry in `routes` and none in `accepted` has no budget at all. Reported only
  // when neither guard above already failed, so one wipe is one failure with one cause.
  const budgeted = new Set([...recorded, ...Object.keys(baseline.accepted ?? {})])
  const unrecorded = rows.filter((row) => !budgeted.has(row.route))
  const shrank = failures.some((failure) => failure.kind === 'baseline-shrank')
  // The tolerance is a number in the baseline rather than a constant: the count that exists is
  // written down, so one more cannot accumulate unnoticed, and the routes behind the number are
  // visible in the file instead of implied by a literal. A baseline written before the field
  // existed falls back to the old constant.
  const allowed = Number.isInteger(baseline.unrecorded) ? baseline.unrecorded : BASELINE_MAX_DROPPED
  if (!coverageFailed && !shrank && unrecorded.length > allowed) {
    failures.push({
      route: 'scripts/route-bytes-baseline.json',
      kind: 'baseline-unrecorded',
      before: budgeted.size,
      after: rows.length,
      count: unrecorded.length,
      allowed,
      routes: unrecorded.slice(0, 5).map((row) => row.route),
    })
  }
  return failures
}

/** The pre-#3544 routes, or null when the file is missing (an older checkout). */
function readPre3544() {
  try {
    return JSON.parse(readFileSync(PRE_3544, 'utf8')).routes ?? null
  } catch {
    return null
  }
}

/** The routes recorded by the baseline on the base branch, or null when git cannot say. */
function previousBaselineRoutes() {
  for (const ref of ['origin/main', 'main']) {
    try {
      const text = execFileSync('git', ['show', `${ref}:scripts/route-bytes-baseline.json`], {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      return Object.keys(JSON.parse(text).routes ?? {})
    } catch {
      // try the next ref
    }
  }
  return null
}

/**
 * Accepted entries whose route is back under the bytes it cost before #3544.
 *
 * Each accepted entry's removal rule says to delete it at that point, and the check is against the
 * pre-#3544 number rather than the accepted one: the accepted bytes are a ceiling somebody set when
 * they gave up, so a route can sit comfortably under it for days while the debt is already paid. The
 * gate cannot delete an entry on its own - that is a change to the baseline - but it can say the
 * entry is due, every run, so the list shrinks without anyone having to remember to look.
 */
export function paidDownEntries(accepted, rows, preRoutes) {
  if (!preRoutes) return []
  const measured = new Map(rows.map((row) => [row.route, row.bytes]))
  return Object.keys(accepted).filter((route) => {
    const before = preRoutes[route]
    const bytes = measured.get(route)
    return before !== undefined && bytes !== undefined && bytes < before
  })
}

/**
 * Regressions: routes over their recorded budget, by both the percent and the KB tolerance.
 *
 * A route with no recorded bytes is held to the median of the measured routes plus the same percent
 * tolerance, unless `newRouteKb` names an absolute ceiling. A fixed absolute limit was the first
 * shape of this rule and it was wrong: this app's routes sit around 5.7 MB each, so a fixed 3000 KB
 * ceiling failed every new route the day it was added, including a four-line page.
 *
 * Pass `total` (from `totalDrift`) to judge the routes against the tree's total as well. While the
 * total sits over what the baseline records, the per-route allowance shrinks toward zero in
 * proportion, and a `total-drift` failure leads the list: the total is the finding, and the routes
 * past their own row are what it is made of.
 */
export function regressions(
  rows,
  baseline,
  {
    pct = 2,
    kb = 8,
    newRouteKb = null,
    accepted = baseline.accepted ?? {},
    cap = ACCEPTED_CAP,
    total = null,
  } = {},
) {
  const failures = []
  const drift = total
  const pressure = pressureOf(drift)
  const effPct = pct * (1 - pressure)
  const effKb = kb * (1 - pressure)
  if (drift && drift.over) {
    failures.push({
      route: 'every route',
      kind: 'total-drift',
      bytes: drift.measured,
      was: drift.recorded,
      growth: drift.growth,
      ratio: drift.ratio,
      counted: drift.counted,
      pct: drift.pct,
      kb: drift.kb,
    })
  }
  const acceptedNames = Object.keys(accepted)
  if (acceptedNames.length > cap) {
    failures.push({
      route: acceptedNames.join(', '),
      kind: 'accepted-cap-exceeded',
      count: acceptedNames.length,
      limit: cap,
    })
  }
  const sorted = rows.map((row) => row.bytes).sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0
  const newLimit = newRouteKb === null ? median * (1 + effPct / 100) : newRouteKb * 1024
  for (const row of rows) {
    // An accepted route is a stated debt, not a silent re-baseline: it carries a number and a reason
    // in the baseline file, it is printed on every run, and it still fails if it grows past its own
    // accepted bytes. Removing the entry is what closes the debt.
    const waiver = accepted[row.route]
    if (waiver) {
      const limit = waiver.bytes * (1 + effPct / 100)
      if (row.bytes > limit) {
        failures.push({
          route: row.route,
          kind: 'accepted-route-grew',
          bytes: row.bytes,
          was: waiver.bytes,
          growth: row.bytes - waiver.bytes,
          removal: waiver.removal ?? waiver.reason,
        })
      }
      continue
    }
    const recorded = baseline.routes?.[row.route]
    if (recorded === undefined) {
      if (row.bytes > newLimit) {
        failures.push({
          route: row.route,
          kind: 'new-route-over-budget',
          bytes: row.bytes,
          limit: newLimit,
        })
      }
      continue
    }
    const growth = row.bytes - recorded
    if (growth > effKb * 1024 && growth > recorded * (effPct / 100)) {
      failures.push({
        route: row.route,
        kind: 'grew',
        bytes: row.bytes,
        was: recorded,
        growth,
        allowance: { pct: effPct, kb: effKb },
      })
    }
  }
  return failures
}

/**
 * Recorded bytes above the tree's measurement: a ceiling nobody can spend.
 *
 * The growth rule above only bites where the recorded number is still below the measurement, so a
 * row that sits *above* the tree is allowance a regression can spend without this check noticing,
 * and nothing noticed it (#5213: the audit read a baseline recording 608 MB over 294 routes against
 * a tree measuring 336 MB, which made the ratchet inert for 279 of them; the file was re-cut since,
 * and two rows still carried 813 KB and 703 KB of it). The band is the growth band, symmetric: a
 * route that shrinks by a rounding-level amount is not a finding, and one that loses a real import
 * is, because the number it was given is then the number a regression gets for free.
 *
 * An accepted route is skipped: its entry is a stated debt with its own ceiling and its own removal
 * rule, printed on every run.
 */
export function baselineSlack(
  rows,
  baseline,
  { pct = 2, kb = 8, accepted = baseline.accepted ?? {} } = {},
) {
  const failures = []
  for (const row of rows) {
    if (accepted[row.route]) continue
    const recorded = baseline.routes?.[row.route]
    if (recorded === undefined) continue
    const slack = recorded - row.bytes
    if (slack > kb * 1024 && slack > recorded * (pct / 100)) {
      failures.push({
        route: row.route,
        kind: 'baseline-slack',
        bytes: row.bytes,
        was: recorded,
        slack,
      })
    }
  }
  return failures
}

/**
 * The esbuild configuration every route-byte instrument bundles with.
 *
 * Exported rather than copied: `route-bytes-domains.mjs` splits the same chunks by core domain, and
 * a figure from one instrument is only comparable with the other if both came from this config.
 */
export function bundleOptions(entryPoints, outdir, web = WEB) {
  return {
    entryPoints,
    absWorkingDir: web,
    bundle: true,
    write: false,
    splitting: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    outdir,
    chunkNames: 'chunks/[name]-[hash]',
    tsconfig: join(web, 'tsconfig.json'),
    jsx: 'automatic',
    platform: 'browser',
    // The bundling contract's list, not this gate's: esbuild has no `.mjs` by default and the i18n
    // registry imports its lane table as a generated `.mjs` module (bundle-contract.mjs explains).
    resolveExtensions: RESOLVE_EXTENSIONS,
    loader: { '.css': 'empty', '.svg': 'dataurl' },
    // Node builtins and the runtime the app never bundles are resolved by Next, not by esbuild.
    external: [
      'node:*',
      'react',
      'react-dom',
      'react/jsx-runtime',
      'next',
      'next/*',
      'better-sqlite3',
      '@sqlite.org/sqlite-wasm',
    ],
    metafile: true,
    logLevel: 'error',
  }
}

async function measure() {
  const esbuild = await import('esbuild')
  const pages = pageFiles()
  rmSync(ENTRY_DIR, { recursive: true, force: true })
  mkdirSync(ENTRY_DIR, { recursive: true })
  const entryPoints = {}
  const routeOf = {}
  for (const page of pages) {
    const route = routePathOf(page)
    const name = route === '/' ? '_root' : route.slice(1).replace(/[^a-zA-Z0-9]+/g, '_')
    const entry = join(ENTRY_DIR, `${name}.ts`)
    writeFileSync(entry, `import * as page from ${JSON.stringify(page)}\nconsole.log(page)\n`)
    entryPoints[name] = entry
    routeOf[name] = route
  }
  const result = await esbuild.build(bundleOptions(entryPoints, OUT_DIR))
  const outputs = result.metafile.outputs
  const keys = Object.keys(outputs).map((key) => resolve(WEB, key))
  const rows = []
  for (const [name, route] of Object.entries(routeOf)) {
    const start = keys.find((key) => key.endsWith(`${sep}${name}.js`))
    if (!start) continue
    rows.push({
      route,
      bytes: firstLoadBytes(start, outputs),
      packages: packageBreakdown(start, outputs),
    })
  }
  rows.sort((a, b) => b.bytes - a.bytes)
  return { rows, esbuildVersion: esbuild.version }
}

/**
 * How long an accepted entry may stand before it is a finding rather than an allowance.
 *
 * An accepted entry is a waiver with a removal rule. Nothing in the tree noticed when the rule was
 * not paid, so an entry could outlive its plan indefinitely and every reader treated the number as
 * the budget. This turns the age into a verdict: an entry whose reason was written more than
 * `ACCEPTED_MAX_AGE_DAYS` ago, with its removal rule still unlanded, fails the strict run.
 */
const ACCEPTED_MAX_AGE_DAYS = 30

export function staleAllowances(baseline, now = new Date()) {
  const failures = []
  for (const [route, waiver] of Object.entries(baseline.accepted ?? {})) {
    if (!waiver.reasonDate) continue
    const written = new Date(`${waiver.reasonDate}T00:00:00Z`)
    if (Number.isNaN(written.getTime())) continue
    const days = Math.floor((now.getTime() - written.getTime()) / 86400000)
    if (days > ACCEPTED_MAX_AGE_DAYS) {
      failures.push({
        kind: 'accepted-stale',
        route,
        days,
        removal: waiver.removal ?? 'no removal rule recorded',
      })
    }
  }
  return failures
}

function main(argv) {
  const strict = argv.includes('--strict')
  const writeBaseline = argv.includes('--write-baseline')
  const writeTotal = argv.includes('--write-total')
  const asJson = argv.includes('--json')
  const topIndex = argv.indexOf('--top')
  const top = topIndex === -1 ? 10 : Number(argv[topIndex + 1]) || 10
  const pct = Number(process.env.ROUTE_BYTES_TOLERANCE_PCT ?? 2)
  const kb = Number(process.env.ROUTE_BYTES_TOLERANCE_KB ?? 8)
  const totalPct = Number(process.env.ROUTE_BYTES_TOTAL_PCT ?? TOTAL_TOLERANCE_PCT)
  const totalKb = Number(process.env.ROUTE_BYTES_TOTAL_KB ?? TOTAL_TOLERANCE_KB)
  const newRouteKb = process.env.ROUTE_BYTES_NEW_ROUTE_KB
    ? Number(process.env.ROUTE_BYTES_NEW_ROUTE_KB)
    : null

  return measure().then(({ rows, esbuildVersion }) => {
    const baseline = existsSync(BASELINE)
      ? JSON.parse(readFileSync(BASELINE, 'utf8'))
      : { esbuild: esbuildVersion, routes: {} }
    const drift = totalDrift(rows, baseline, { pct: totalPct, kb: totalKb })
    const previousRoutes = strict ? previousBaselineRoutes() : null
    const shrinkNotRun = strict && shrinkGuardNotRun(previousRoutes)
    const failures = strict
      ? [
          ...baselineGuards(rows, baseline, previousRoutes),
          ...regressions(rows, baseline, { pct, kb, newRouteKb, total: drift }),
          ...baselineSlack(rows, baseline, { pct, kb }),
          ...staleAllowances(baseline),
        ]
      : []
    const total = rows.reduce((sum, row) => sum + row.bytes, 0)
    const median = rows.length ? rows[Math.floor(rows.length / 2)].bytes : 0

    if (writeBaseline) {
      const routes = Object.fromEntries(rows.map((row) => [row.route, row.bytes]))
      // The unrecorded tolerance is written here with the routes it belongs to, so a re-baseline
      // that pays the routes down lowers it, and one that adds a route without an entry has to say
      // so in the same file.
      const budgetedNow = new Set([...Object.keys(routes), ...Object.keys(baseline.accepted ?? {})])
      const unrecordedNow = rows.filter((row) => !budgetedNow.has(row.route)).length
      writeFileSync(
        BASELINE,
        `${JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            note: 'Per-route bytes from scripts/check-route-bytes.mjs: esbuild static eager-reach, an upper bound on first-load JS, not a browser measurement. Regenerate with --write-baseline when a change legitimately moves a route, and say why in the PR.',
            esbuild: esbuildVersion,
            routes,
            unrecorded: unrecordedNow,
            ...(baseline.total ? { total: baseline.total } : {}),
            ...(baseline.accepted ? { accepted: baseline.accepted } : {}),
          },
          null,
          2,
        )}\n`,
      )
      console.log(
        `wrote ${relative(ROOT, BASELINE)} with ${rows.length} route(s), esbuild ${esbuildVersion}`,
      )
    }

    if (writeTotal) {
      // The one number a per-route re-cut cannot move. Written deliberately, kept by
      // --write-baseline, and the only way to move it is to run this again and say why in the PR.
      writeFileSync(
        BASELINE,
        `${JSON.stringify(
          {
            ...baseline,
            esbuild: esbuildVersion,
            total: { bytes: total, routes: rows.length, generatedAt: new Date().toISOString() },
          },
          null,
          2,
        )}\n`,
      )
      console.log(
        `pinned the tree total in ${relative(ROOT, BASELINE)} at ${(total / 1024).toFixed(0)} KB across ${rows.length} route(s); a per-route --write-baseline keeps it`,
      )
    }

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            esbuild: esbuildVersion,
            tolerance: { pct, kb, newRouteKb, totalPct, totalKb },
            total: drift,
            accepted: baseline.accepted ?? {},
            rows,
            failures,
          },
          null,
          2,
        ),
      )
      return exitCodeFor(failures, shrinkNotRun)
    }

    const kbf = (bytes) => `${(bytes / 1024).toFixed(0)} KB`
    console.log(
      `route bytes (esbuild static eager-reach, upper bound): ${rows.length} routes, esbuild ${esbuildVersion}`,
    )
    console.log(
      '  enforced number: per-route first-load, the route entry chunk plus every chunk it imports. The shell-only figure is a diagnostic subset, never a budget.',
    )
    console.log(
      `  heaviest ${kbf(rows[0]?.bytes ?? 0)} (${rows[0]?.route ?? '-'}), median ${kbf(median)}, total ${kbf(total)}`,
    )
    console.log(
      `  total drift: ${kbf(Math.abs(drift.growth))} ${drift.growth >= 0 ? 'over' : 'under'} the ${kbf(drift.recorded)} ${drift.pinned ? 'pinned as the tree total' : 'recorded for the same routes'} (${(drift.ratio * 100).toFixed(1)}%, tolerance ${drift.pct}% and ${kbf(drift.kb * 1024)}); ${drift.unrecorded} measured route(s) the baseline does not record`,
    )
    for (const row of rows.slice(0, top)) {
      const packages = row.packages
        .slice(0, 4)
        .map(([name, bytes]) => `${name} ${kbf(bytes)}`)
        .join(', ')
      console.log(`  ${kbf(row.bytes).padStart(9)}  ${row.route}  (${packages})`)
    }
    const accepted = baseline.accepted ?? {}
    const pre3544 = readPre3544()
    console.log(`accepted entries: ${Object.keys(accepted).length} of a cap of ${ACCEPTED_CAP}`)
    // Each accepted entry prints the measurement beside the ceiling it was given, and how much of
    // the tolerance is left before it fails again. A ceiling whose remaining headroom is invisible
    // is one nobody notices being consumed, one merge at a time.
    const measuredBytes = new Map(rows.map((row) => [row.route, row.bytes]))
    const acceptedPressure = pressureOf(drift)
    for (const [route, waiver] of Object.entries(accepted)) {
      const bytes = measuredBytes.get(route)
      const limit = waiver.bytes * (1 + (pct * (1 - acceptedPressure)) / 100)
      const standing =
        bytes === undefined
          ? 'not measured this run'
          : `${kbf(Math.abs(bytes - waiver.bytes))} ${bytes >= waiver.bytes ? 'over' : 'under'} the accepted bytes, ${kbf(Math.max(0, limit - bytes))} of headroom left`
      const before = pre3544?.[route]
      const versus =
        before === undefined || bytes === undefined
          ? ''
          : `, ${bytes < before ? `${kbf(before - bytes)} under` : `${kbf(bytes - before)} over`} its pre-#3544 ${kbf(before)}`
      const age = waiver.reasonDate
        ? `, reason written ${Math.max(0, Math.floor((Date.now() - new Date(`${waiver.reasonDate}T00:00:00Z`).getTime()) / 86400000))} day(s) ago`
        : ''
      console.log(
        `accepted ${route} at ${kbf(waiver.bytes)}, measured ${bytes === undefined ? '-' : kbf(bytes)}: ${standing}${versus}${age} (${waiver.reason})`,
      )
    }
    const paidDown = paidDownEntries(accepted, rows, pre3544)
    if (paidDown.length) {
      console.log(
        `paid down: ${paidDown.join(', ')} ${paidDown.length === 1 ? 'is' : 'are'} under the bytes ${paidDown.length === 1 ? 'it' : 'they'} cost before #3544 - each entry's own removal rule says to delete ${paidDown.length === 1 ? 'it' : 'them'}`,
      )
    }
    if (shrinkNotRun) {
      console.log(
        'NOT-RUN baseline-shrink: no base branch in this clone (detached HEAD, or a shallow clone without origin/main), so the shrink guard had nothing to compare against. The unrecorded guard still ran: it needs no base branch and catches a wipe after it has merged.',
      )
    }
    if (strict && failures.length === 0) {
      const named = Object.keys(accepted)
      console.log(
        `ok: no route grew past its recorded bytes and the total is within ${kbf(drift.kb * 1024)} of what the baseline records${named.length ? ` (${named.length} accepted: ${named.join(', ')})` : ''}`,
      )
    }
    for (const failure of failures) {
      const detail =
        failure.kind === 'grew'
          ? `grew ${kbf(failure.growth)} (${kbf(failure.was)} -> ${kbf(failure.bytes)})`
          : failure.kind === 'baseline-slack'
            ? `records ${kbf(failure.was)} and measures ${kbf(failure.bytes)}: ${kbf(failure.slack)} of that recorded number is allowance a regression can spend without this check noticing. Lower the row, or re-baseline with --write-baseline and say why in the PR.`
            : failure.kind === 'total-drift'
              ? `the ${failure.counted} route(s) the baseline records measure ${kbf(failure.bytes)} together against ${kbf(failure.was)} recorded, ${kbf(failure.growth)} over (${(failure.ratio * 100).toFixed(1)}%, tolerance ${failure.pct}% and ${kbf(failure.kb * 1024)}). A re-baseline of one route does not clear this: the total moves with the rows it writes, so the drift has to be paid down or stated as an accepted entry.`
              : failure.kind === 'accepted-route-grew'
                ? `grew past its accepted bytes ${kbf(failure.growth)} (${kbf(failure.was)} -> ${kbf(failure.bytes)}). What pays this entry down: ${failure.removal}`
                : failure.kind === 'baseline-empty'
                  ? `records ${failure.before} route(s) but the tree measures ${failure.after}. A baseline that lost its routes makes every route read as new; restore it from git history or regenerate it with --write-baseline.`
                  : failure.kind === 'baseline-unrecorded'
                    ? `records no entry for ${failure.count} of the ${failure.after} route(s) the tree measures (${failure.routes.join(', ')}${failure.count > failure.routes.length ? ', ...' : ''}), and the recorded tolerance is ${failure.allowed ?? BASELINE_MAX_DROPPED}. A route with no entry has no budget; give it an entry, or raise the recorded tolerance with --write-baseline and say why in the PR.`
                    : failure.kind === 'baseline-shrank'
                      ? `went from ${failure.before} to ${failure.after} recorded route(s), dropping ${failure.count} that still exist. Restore them, or regenerate with --write-baseline and say why in the PR.`
                      : failure.kind === 'accepted-stale'
                        ? `has an accepted reason written ${failure.days} days ago and its removal rule has not landed: ${failure.removal}. An allowance that outlives its plan is debt nobody is paying - land the removal, or write a new reason and date saying why it still stands.`
                        : failure.kind === 'accepted-cap-exceeded'
                          ? `has ${failure.count} accepted entries and the cap is ${failure.limit}. The cap is a limit, not a suggestion: a PR adding one must remove another. acceptedCapReason records why the cap sits where it does; it does not lift it.`
                          : `is a new route at ${kbf(failure.bytes)} (over ${kbf(failure.limit)})`
      console.log(`FAIL ${failure.route} ${detail}`)
    }
    if (failures.length) {
      const slackCount = failures.filter((failure) => failure.kind === 'baseline-slack').length
      const overCount = failures.filter(
        (failure) => failure.kind !== 'total-drift' && failure.kind !== 'baseline-slack',
      ).length
      if (overCount || failures.some((failure) => failure.kind === 'total-drift')) {
        console.log(
          `\n${overCount} route(s) over their own budget of ${rows.length}; the tree is ${kbf(Math.abs(drift.growth))} ${drift.growth >= 0 ? 'over' : 'under'} the ${kbf(drift.recorded)} the baseline records. Move the import behind next/dynamic or import(), or re-baseline with --write-baseline and say why in the PR.`,
        )
      }
      if (slackCount) {
        console.log(
          `\n${slackCount} route(s) record more than the tree measures, beyond the ${pct}% and ${kbf(kb * 1024)} band: a recorded number above the measurement is allowance a real regression can spend without this check noticing. Lower those rows, or re-baseline with --write-baseline and say why in the PR.`,
        )
      }
    }
    return exitCodeFor(failures, shrinkNotRun)
  })
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
