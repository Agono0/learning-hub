#!/usr/bin/env node
/**
 * check-bundle-budget.mjs — first-load JS per route, and a budget that fails the build.
 *
 * Reads the Next.js App Router build manifest the production build already writes,
 * sums the raw bytes of the chunks each route loads, prints the heaviest routes, and
 * exits non-zero when a route is over budget. Missing manifests (a target that does
 * not produce them, a partial checkout) exit 2 with a note: this is a budget gate,
 * never a build blocker of its own, and a skip is not a pass. Exit 2 is the repo's
 * "could not run" contract (`run-checks.mjs` `classify()` reads it as COULD-NOT-RUN),
 * which is why this is not 0: a green here used to mean "the build produced no
 * manifest" as often as it meant "every route fits".
 *
 * Usage:
 *   node scripts/check-bundle-budget.mjs                     # default budget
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

  if (!existsSync(manifestPath)) {
    console.log(`bundle budget: could not run - ${manifestPath} is absent (build did not produce it)`)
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
  const over = overBudget(rows, budgetKb)

  if (asJson) {
    console.log(JSON.stringify({ budgetKb, over, rows }, null, 2))
  } else {
    const kb = (b) => `${(b / 1024).toFixed(0)} KB`
    console.log(`bundle budget: ${budgetKb} KB per route, ${rows.length} routes`)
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
