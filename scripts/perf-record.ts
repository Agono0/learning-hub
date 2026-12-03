#!/usr/bin/env tsx
/**
 * Write the performance record for a release (spec 16.40, SPD-008 rules 1 to 6).
 *
 * One file per release under `docs/perf/`, listing every route the app has against its budget. With no
 * measurements handed in, every row says "not measured" — which is the honest state until someone runs
 * a build and pastes the numbers in. The point of the file is that "we did not measure this" is written
 * down rather than implied by an empty table.
 *
 *   npm run perf:record -- --release 2026-12-03
 *   npm run perf:record -- --release 2026-12-03 --measurements docs/perf/2026-12-03.measurements.json
 *
 * A measurements file is an array of `{ path, initialJsKb, measuredAt, device, method }` — the same
 * `Measurement` shape core validates, so a row without a device or a method is rejected instead of
 * rendered.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { renderRecord, type RecordEntry } from '../packages/core/src/perf/record'
import type { Measurement } from '../packages/core/src/perf/budgets'

const ROOT = resolve(import.meta.dirname, '..')
const APP = join(ROOT, 'apps/web/app')

function arg(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? (process.argv[index + 1] ?? null) : null
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (name === 'page.tsx') out.push(path)
  }
  return out
}

function routeOf(pageFile: string): string {
  const segments = relative(APP, pageFile)
    .replace(/\/?page\.tsx$/, '')
    .split('/')
    .filter((segment) => segment && !(segment.startsWith('(') && segment.endsWith(')')))
  return `/${segments.join('/')}`.replace(/\/$/, '') || '/'
}

const release = arg('release')
if (!release) {
  console.error('perf-record: pass --release <name>, such as 2026-12-03 or v0.1.0-nightly.20261203')
  process.exit(2)
}

const measurementsPath = arg('measurements')
const measurements: Measurement[] = measurementsPath
  ? (JSON.parse(readFileSync(resolve(ROOT, measurementsPath), 'utf8')) as Measurement[])
  : []

const byPath = new Map(measurements.map((measurement) => [measurement.path, measurement]))
const routes = walk(APP).map(routeOf).sort()

const entries: RecordEntry[] = routes.map((path) => ({
  path,
  measurement: byPath.get(path) ?? null,
  note: byPath.has(path) ? '' : 'no build measurement yet',
}))

const generatedAt = new Date().toISOString()
const markdown = renderRecord({ release, generatedAt, entries })
const outPath = join(ROOT, 'docs/perf', `${release}.md`)
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, markdown)

const unused = measurements.filter((measurement) => !routes.includes(measurement.path))
console.log(
  `wrote ${relative(ROOT, outPath)}: ${routes.length} routes, ${measurements.length} measurements`,
)
if (unused.length) {
  console.warn(
    `perf-record: ${unused.length} measurement(s) name a route the app does not have: ${unused
      .map((measurement) => measurement.path)
      .join(', ')}`,
  )
}
