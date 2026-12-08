#!/usr/bin/env node
/**
 * check-bundle-budget.mjs — first-load JS per route, and a budget that fails the build.
 *
 * Reads the Next.js App Router build manifest the production build already writes,
 * sums the raw bytes of the chunks each route loads, prints the heaviest routes, and
 * exits non-zero when a route is over budget.
 *
 * With no manifest there is nothing to measure, and a gate that reports a pass for a
 * measurement that never happened is the defect this file was fixed for (#6290). So the two
 * outcomes are different words and, under `--require-build`, different exit codes:
 *
 *   measured      -> "measured N route(s)" and a budget verdict
 *   not measured  -> "NOT MEASURED", naming the manifest path and the step that writes it;
 *                    exit 1 under `--require-build`, exit 0 otherwise
 *
 * `--require-build` is what the CI step after `next build` passes. The runner does not pass it:
 * the runner has no build, which is why this check is in NOT_IN_RUNNER with that reason rather
 * than in the members.
 *
 * Usage:
 *   node scripts/check-bundle-budget.mjs                       # default budget, tolerates no build
 *   node scripts/check-bundle-budget.mjs --require-build       # no build is a failure
 *   BUNDLE_BUDGET_KB=900 node scripts/check-bundle-budget.mjs
 *   node scripts/check-bundle-budget.mjs --top 15 --json
 */
import { readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Default per-route first-load budget in KB of raw (uncompressed) chunk bytes.
 * Deliberately generous as a starting ceiling: it catches a route that doubles, not a
 * route that is a little heavy. Ratchet it down once a real build has been measured.
 */
export const DEFAULT_BUDGET_KB = 2500

/**
 * Pure: `{ "/route": ["chunks/a.js", ...] }` plus a size reader → one row per route.
 * A chunk listed twice for the same route counts once (the browser downloads it once).
 */
export function summarizeRouteSizes(manifest, sizeOf) {
  const rows = []
  for (const [route, files] of Object.entries(manifest?.pages ?? {})) {
    const unique = [...new Set(files)]
    let bytes = 0
    let missing = 0
    for (const file of unique) {
      const size = sizeOf(file)
      if (size === null) missing++
      else bytes += size
    }
    rows.push({ route, bytes, chunks: unique.length, missing })
  }
  rows.sort((a, b) => b.bytes - a.bytes)
  return rows
}

/** Pure: which rows are over the budget, heaviest first. */
export function overBudget(rows, budgetKb) {
  const limit = budgetKb * 1024
  return rows.filter((r) => r.bytes > limit)
}

function main(argv) {
  const nextDir = join(process.cwd(), 'apps', 'web', '.next')
  const manifestPath = join(nextDir, 'app-build-manifest.json')
  const topIndex = argv.indexOf('--top')
  const top = topIndex === -1 ? 10 : Number(argv[topIndex + 1]) || 10
  const asJson = argv.includes('--json')
  const budgetKb = Number(process.env.BUNDLE_BUDGET_KB ?? DEFAULT_BUDGET_KB)
  const requireBuild = argv.includes('--require-build')

  if (!existsSync(manifestPath)) {
    const why = `no build to measure: ${manifestPath} is not there. The step that writes it is the production build (next build in apps/web, or the CI Build step that runs it).`
    if (requireBuild) {
      console.error(`bundle budget: NOT MEASURED - ${why}`)
      return 1
    }
    console.log(
      `bundle budget: could not run - ${manifestPath} is absent (build did not produce it)`,
    )
    return 2
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const rows = summarizeRouteSizes(manifest, (file) => {
    const path = join(nextDir, file)
    try {
      return statSync(path).size
    } catch {
      return null
    }
  })
  const unmeasured = rows.filter((r) => r.missing > 0)
  if (unmeasured.length > 0) {
    console.error(
      `bundle budget: could not run - ${unmeasured.length} route(s) have chunk files that could not be stat'ed, so their size is unknown`,
    )
    for (const row of unmeasured)
      console.error(`  - ${row.route}: ${row.missing} of ${row.chunks} chunk file(s) unreadable`)
    console.error('  A route measured without them reads as small. Fix the tree, then re-run.')
    return 2
  }
  const over = overBudget(rows, budgetKb)

  if (asJson) {
    console.log(JSON.stringify({ budgetKb, over, rows }, null, 2))
  } else {
    const kb = (b) => `${(b / 1024).toFixed(0)} KB`
    console.log(`bundle budget: measured ${rows.length} route(s) against ${budgetKb} KB per route`)
    for (const row of rows.slice(0, top)) {
      const mark = row.bytes > budgetKb * 1024 ? 'OVER' : ' ok '
      console.log(`  ${mark} ${kb(row.bytes).padStart(9)}  ${row.route}`)
    }
    if (over.length > 0) {
      console.error(`bundle budget: ${over.length} route(s) over ${budgetKb} KB`)
      return 1
    }
  }
  return over.length > 0 ? 1 : 0
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(main(process.argv.slice(2)))
}
