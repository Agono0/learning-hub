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
 * Read the ceiling with that in mind: if this instrument over-counts (zod's 64 locale tables, 258 KB, and the
 * core barrel's namespace objects are suspected, see docs/perf/route-bytes-findings-and-catalog-split.md), the
 * new-route ceiling and every baseline derived from it are in inflated units, so the gate may have passed
 * things it should not have. A real `next build` on a bigger box is what settles it.
 *
 * It is NOT a budget claim. Never quote a number from this file as "first-load JS in the browser";
 * quote it as "esbuild static eager-reach, an upper bound". The real budget stays
 * `check-bundle-budget.mjs`, on a box where the build fits.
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
 *   node scripts/check-route-bytes.mjs --top 20 --json
 *
 * Tolerance. A route fails when it grows by more than ROUTE_BYTES_TOLERANCE_PCT percent (default 2)
 * AND more than ROUTE_BYTES_TOLERANCE_KB kilobytes (default 8). Both must be exceeded, so a tiny
 * route does not fail on a rounding-level change and a big route cannot absorb a real import. A new
 * route is held to the median of the measured routes plus the same percent tolerance, so a page
 * cannot arrive already heavy without someone writing the number down; ROUTE_BYTES_NEW_ROUTE_KB
 * overrides that with an absolute ceiling.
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
 * Two, for one documented, temporary reason: two routes carry the same catalog tail, reached through
 * createTranslator into the full catalog set, and both come off when the i18n split lands. An
 * accepted map that grows is a re-baseline with extra steps: each entry is a route nobody has to
 * fix. So the cap is a limit and not a suggestion - a third entry fails with or without a stated
 * reason, and `acceptedCapReason` in the baseline records why the cap sits where it does rather than
 * lifting it. The count prints on every run so nobody has to open the file to know where it stands.
 */
export const ACCEPTED_CAP = 2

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
 *    in the tree may disappear from it in one change. A route deleted from the tree may.
 *
 * What the guards cannot see. The shrink guard compares with origin/main, so it protects a branch:
 * once a wipe is merged, origin/main IS the wiped file and the comparison finds nothing. On main only
 * the count check (coverage) can see a wipe, and it sees one only while the baseline holds fewer than
 * half the measured routes; a baseline cut from 253 routes to 130 passes it. Do not trust either guard
 * further than that. When git cannot name a base branch the shrink guard does not run, silently.
 */
export const BASELINE_MIN_ROWS = 20
export const BASELINE_MIN_COVERAGE = 0.5
export const BASELINE_MAX_DROPPED = 5

export function baselineGuards(rows, baseline, previousRoutes = null) {
  const failures = []
  const recorded = new Set(Object.keys(baseline.routes ?? {}))
  const measured = new Set(rows.map((row) => row.route))
  if (rows.length >= BASELINE_MIN_ROWS && recorded.size < rows.length * BASELINE_MIN_COVERAGE) {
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
  return failures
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
 * Regressions: routes over their recorded budget, by both the percent and the KB tolerance.
 *
 * A route with no recorded bytes is held to the median of the measured routes plus the same percent
 * tolerance, unless `newRouteKb` names an absolute ceiling. A fixed absolute limit was the first
 * shape of this rule and it was wrong: this app's routes sit around 5.7 MB each, so a fixed 3000 KB
 * ceiling failed every new route the day it was added, including a four-line page.
 */
export function regressions(
  rows,
  baseline,
  { pct = 2, kb = 8, newRouteKb = null, accepted = baseline.accepted ?? {} } = {},
) {
  const failures = []
  const acceptedNames = Object.keys(accepted)
  if (acceptedNames.length > ACCEPTED_CAP) {
    failures.push({
      route: acceptedNames.join(', '),
      kind: 'accepted-cap-exceeded',
      count: acceptedNames.length,
      limit: ACCEPTED_CAP,
    })
  }
  const sorted = rows.map((row) => row.bytes).sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0
  const newLimit = newRouteKb === null ? median * (1 + pct / 100) : newRouteKb * 1024
  for (const row of rows) {
    // An accepted route is a stated debt, not a silent re-baseline: it carries a number and a reason
    // in the baseline file, it is printed on every run, and it still fails if it grows past its own
    // accepted bytes. Removing the entry is what closes the debt.
    const waiver = accepted[row.route]
    if (waiver) {
      const limit = waiver.bytes * (1 + pct / 100)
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
    if (growth > kb * 1024 && growth > recorded * (pct / 100)) {
      failures.push({ route: row.route, kind: 'grew', bytes: row.bytes, was: recorded, growth })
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

function main(argv) {
  const strict = argv.includes('--strict')
  const writeBaseline = argv.includes('--write-baseline')
  const asJson = argv.includes('--json')
  const topIndex = argv.indexOf('--top')
  const top = topIndex === -1 ? 10 : Number(argv[topIndex + 1]) || 10
  const pct = Number(process.env.ROUTE_BYTES_TOLERANCE_PCT ?? 2)
  const kb = Number(process.env.ROUTE_BYTES_TOLERANCE_KB ?? 8)
  const newRouteKb = process.env.ROUTE_BYTES_NEW_ROUTE_KB
    ? Number(process.env.ROUTE_BYTES_NEW_ROUTE_KB)
    : null

  return measure().then(({ rows, esbuildVersion }) => {
    const baseline = existsSync(BASELINE)
      ? JSON.parse(readFileSync(BASELINE, 'utf8'))
      : { esbuild: esbuildVersion, routes: {} }
    const failures = strict
      ? [
          ...baselineGuards(rows, baseline, previousBaselineRoutes()),
          ...regressions(rows, baseline, { pct, kb, newRouteKb }),
        ]
      : []
    const total = rows.reduce((sum, row) => sum + row.bytes, 0)
    const median = rows.length ? rows[Math.floor(rows.length / 2)].bytes : 0

    if (writeBaseline) {
      const routes = Object.fromEntries(rows.map((row) => [row.route, row.bytes]))
      writeFileSync(
        BASELINE,
        `${JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            note: 'Per-route bytes from scripts/check-route-bytes.mjs: esbuild static eager-reach, an upper bound on first-load JS, not a browser measurement. Regenerate with --write-baseline when a change legitimately moves a route, and say why in the PR.',
            esbuild: esbuildVersion,
            routes,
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

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            esbuild: esbuildVersion,
            tolerance: { pct, kb, newRouteKb },
            accepted: baseline.accepted ?? {},
            rows,
            failures,
          },
          null,
          2,
        ),
      )
      return failures.length ? 1 : 0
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
    for (const row of rows.slice(0, top)) {
      const packages = row.packages
        .slice(0, 4)
        .map(([name, bytes]) => `${name} ${kbf(bytes)}`)
        .join(', ')
      console.log(`  ${kbf(row.bytes).padStart(9)}  ${row.route}  (${packages})`)
    }
    const accepted = baseline.accepted ?? {}
    console.log(`accepted entries: ${Object.keys(accepted).length} of a cap of ${ACCEPTED_CAP}`)
    for (const [route, waiver] of Object.entries(accepted)) {
      console.log(`accepted ${route} at ${kbf(waiver.bytes)} (${waiver.reason})`)
    }
    if (strict && failures.length === 0) {
      const named = Object.keys(accepted)
      console.log(
        `ok: no route grew past its recorded bytes${named.length ? ` (${named.length} accepted: ${named.join(', ')})` : ''}`,
      )
    }
    for (const failure of failures) {
      const detail =
        failure.kind === 'grew'
          ? `grew ${kbf(failure.growth)} (${kbf(failure.was)} -> ${kbf(failure.bytes)})`
          : failure.kind === 'accepted-route-grew'
            ? `grew past its accepted bytes ${kbf(failure.growth)} (${kbf(failure.was)} -> ${kbf(failure.bytes)}). What pays this entry down: ${failure.removal}`
            : failure.kind === 'baseline-empty'
              ? `records ${failure.before} route(s) but the tree measures ${failure.after}. A baseline that lost its routes makes every route read as new; restore it from git history or regenerate it with --write-baseline.`
              : failure.kind === 'baseline-shrank'
                ? `went from ${failure.before} to ${failure.after} recorded route(s), dropping ${failure.count} that still exist. Restore them, or regenerate with --write-baseline and say why in the PR.`
                : failure.kind === 'accepted-cap-exceeded'
                  ? `has ${failure.count} accepted entries and the cap is ${failure.limit}. The cap is a limit, not a suggestion: a PR adding one must remove another. acceptedCapReason records why the cap sits where it does; it does not lift it.`
                  : `is a new route at ${kbf(failure.bytes)} (over ${kbf(failure.limit)})`
      console.log(`FAIL ${failure.route} ${detail}`)
    }
    if (failures.length) {
      console.log(
        `\n${failures.length} route(s) regressed. Move the import behind next/dynamic or import(), or re-baseline with --write-baseline and say why in the PR.`,
      )
    }
    return failures.length ? 1 : 0
  })
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
