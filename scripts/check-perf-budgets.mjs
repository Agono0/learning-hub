#!/usr/bin/env node
/**
 * Performance budgets (spec 22/01 REL-107).
 *
 * Budgets are absolute numbers in `perf/budgets.json`, measured against the
 * production build by `scripts/measure-web-perf.mjs`. The check fails when a
 * screen is over budget, and it prints the screens nobody measured, because
 * silence must not read as passing.
 *
 * A measurement is only meaningful from a production build: a development
 * build measures the wrong thing, so the file records the build it came from
 * and the check refuses a development measurement.
 *
 * Usage:
 *   node scripts/measure-web-perf.mjs          # writes perf/measurements.json
 *   node scripts/check-perf-budgets.mjs        # fails on a miss
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const BUDGETS_FILE = 'perf/budgets.json'
export const MEASUREMENTS_FILE = 'perf/measurements.json'

/** Read and validate the budget file. */
export function readBudgets(root) {
  const file = join(root, BUDGETS_FILE)
  if (!existsSync(file)) throw new Error(`${BUDGETS_FILE} is missing`)
  const parsed = JSON.parse(readFileSync(file, 'utf8'))
  const problems = []
  if (parsed?.version !== 1) problems.push('version must be 1')
  if (!Array.isArray(parsed?.screens) || parsed.screens.length === 0)
    problems.push('screens must be a non-empty list')
  const seen = new Set()
  for (const screen of parsed?.screens ?? []) {
    if (!screen.id || !screen.route) problems.push('every screen needs an id and a route')
    if (seen.has(screen.id)) problems.push(`duplicate screen id ${screen.id}`)
    seen.add(screen.id)
    if (!(typeof screen.maxRouteJsKb === 'number' && screen.maxRouteJsKb > 0)) {
      problems.push(`${screen.id} needs a positive maxRouteJsKb`)
    }
  }
  if (problems.length > 0) throw new Error(`${BUDGETS_FILE} is invalid: ${problems.join('; ')}`)
  return parsed
}

/** Read the measurements file, or null when the build has not produced one. */
export function readMeasurements(root, file = MEASUREMENTS_FILE) {
  const path = join(root, file)
  if (!existsSync(path)) return null
  return JSON.parse(readFileSync(path, 'utf8'))
}

/**
 * Compare measurements to budgets. A screen with no measurement is reported as
 * unmeasured; a screen over its budget is a miss that names the delta.
 */
export function checkBudgets(budgets, measurements) {
  if (!measurements) {
    return {
      ok: false,
      reason: 'no-measurements',
      misses: [],
      unmeasured: budgets.screens.map((s) => s.id),
    }
  }
  if (measurements.build !== 'production') {
    return {
      ok: false,
      reason: 'not-a-production-build',
      misses: [],
      unmeasured: budgets.screens.map((s) => s.id),
    }
  }
  const routes = measurements.routes ?? {}
  const misses = []
  const unmeasured = []
  for (const screen of budgets.screens) {
    const measured = routes[screen.route]
    const kb = measured?.routeJsKb
    if (typeof kb !== 'number' || !Number.isFinite(kb)) {
      unmeasured.push(screen.id)
      continue
    }
    if (kb > screen.maxRouteJsKb) {
      misses.push({
        id: screen.id,
        route: screen.route,
        budgetKb: screen.maxRouteJsKb,
        measuredKb: kb,
        deltaKb: Math.round((kb - screen.maxRouteJsKb) * 10) / 10,
      })
    }
  }
  return {
    ok: misses.length === 0,
    reason: misses.length ? 'over-budget' : 'within-budget',
    misses,
    unmeasured,
  }
}

/** A human-readable report; the CI log is the reader. */
export function formatReport(result) {
  const lines = []
  if (result.reason === 'no-measurements') {
    lines.push(
      'No measurements found: run scripts/measure-web-perf.mjs against a production build first.',
    )
  } else if (result.reason === 'not-a-production-build') {
    lines.push(
      'The measurements did not come from a production build; a development build measures the wrong thing.',
    )
  }
  for (const miss of result.misses) {
    lines.push(
      `OVER BUDGET ${miss.id} (${miss.route}): ${miss.measuredKb} kB against ${miss.budgetKb} kB, ${miss.deltaKb} kB over.`,
    )
  }
  if (result.unmeasured.length > 0) {
    lines.push(`Unmeasured screens (not passing, just unknown): ${result.unmeasured.join(', ')}`)
  }
  if (result.ok) lines.push('Every measured screen is within budget.')
  return lines.join('\n')
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const fileIndex = argv.indexOf('--measurements')
  const file = fileIndex >= 0 ? argv[fileIndex + 1] : MEASUREMENTS_FILE
  try {
    const budgets = readBudgets(root)
    const measurements = readMeasurements(root, file)
    const result = checkBudgets(budgets, measurements)
    console.log(formatReport(result))
    return result.ok ? 0 : 1
  } catch (error) {
    console.error(error.message)
    return 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
