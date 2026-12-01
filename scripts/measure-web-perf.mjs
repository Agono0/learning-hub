#!/usr/bin/env node
/**
 * Measure the route JavaScript a production build ships (spec 22/01 REL-107).
 *
 * The measurement is the bytes of the JS files the app-router manifest lists
 * for a route, summed and rounded to 0.1 kB. It is a real measurement of what
 * the browser downloads for that route, not a synthetic score, and it is
 * comparable between runs because it does not depend on the runner's speed.
 *
 * What it does not measure: paint timing or interaction cost. Those need a
 * browser on a fixed profile and are listed as unmeasured in the budget file
 * rather than guessed.
 *
 * Usage: node scripts/measure-web-perf.mjs [--next-dir apps/web/.next] [--out perf/measurements.json]
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** Sum the sizes of the files a manifest lists for one route. */
export function routeBytes(nextDir, files) {
  let bytes = 0
  for (const file of files ?? []) {
    const full = join(nextDir, file)
    if (!existsSync(full)) continue
    bytes += statSync(full).size
  }
  return bytes
}

/** Build the measurements object from a production build directory. */
export function measureBuild(nextDir) {
  const manifestPath = join(nextDir, 'app-build-manifest.json')
  if (!existsSync(manifestPath)) {
    throw new Error(
      `No app-build-manifest.json in ${nextDir}: build the web app first (npm run build)`,
    )
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const routes = {}
  for (const [route, files] of Object.entries(manifest.pages ?? {})) {
    const bytes = routeBytes(nextDir, files)
    routes[route] = { routeJsKb: Math.round((bytes / 1024) * 10) / 10, files: (files ?? []).length }
  }
  return {
    build: 'production',
    measuredAt: new Date().toISOString(),
    nextDir,
    routes,
  }
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const arg = (name, fallback) => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : fallback
  }
  const nextDir = join(root, arg('--next-dir', 'apps/web/.next'))
  const out = join(root, arg('--out', 'perf/measurements.json'))
  try {
    const measurements = measureBuild(nextDir)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, `${JSON.stringify(measurements, null, 2)}\n`)
    const count = Object.keys(measurements.routes).length
    console.log(`Measured ${count} routes from ${nextDir}; wrote ${out}`)
    return 0
  } catch (error) {
    console.error(error.message)
    return 2
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
