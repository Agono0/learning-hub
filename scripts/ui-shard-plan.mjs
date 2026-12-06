#!/usr/bin/env node
/**
 * Balance the browser suite across shards from measured per-spec time.
 *
 * `playwright test --shard=i/N` splits the suite by file order, not by cost, so the four
 * shards in release-ci.yml each got a quarter of the *files* and none of them a quarter of the
 * *time*: one spec that renders a database grid for ninety seconds costs as much as ten short
 * ones, and nothing in the workflow knew that. This script reads the seconds each spec actually
 * took (scripts/ui-shard-timings.json, collected from the shard job logs of a real run) and packs
 * the specs into the shards by longest-first, so the run ends when the slowest shard ends.
 *
 * Rules, in the order they matter:
 *   - Every spec on disk runs exactly once. The plan is built from the spec files in the tree,
 *     not from the timings file, so a spec added in the same commit as this one still runs: it
 *     has no measurement, so it is charged the median of the measured ones and lands on the
 *     shard that is cheapest at that point. A plan that dropped a spec would be worse than no
 *     plan at all, so the packing asserts the union and throws rather than emit a plan with a
 *     gap.
 *   - No measurement at all => the old `--shard=i/N` arguments, unchanged. A workflow that has
 *     never seen a run keeps behaving exactly as it does today.
 *   - The dev-mode accessibility fixtures are not part of the production shards (they are
 *     ignored by playwright.config.ts under LH_PROD and run in their own job), so they are not
 *     packed here either.
 *
 * Usage:
 *   node scripts/ui-shard-plan.mjs                       print the plan and its balance
 *   node scripts/ui-shard-plan.mjs --json                the matrix, for `strategy.matrix`
 *   node scripts/ui-shard-plan.mjs --github-output       append ui_matrix= to $GITHUB_OUTPUT
 *   node scripts/ui-shard-plan.mjs --shards 6            a different shard count
 */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

/** Where the specs live, relative to the repo root (same testDir as apps/web/playwright.config.ts). */
export const UI_DIR = 'apps/web/tests/ui'
/** Measured per-spec seconds. `{ "source": "<run url>", "specs": { "tests/ui/x.spec.ts": 12.3 } }`. */
export const TIMINGS_FILE = 'scripts/ui-shard-timings.json'
export const DEFAULT_SHARDS = 4
/** Ports are spelled out per shard: GitHub's expression parser rejects arithmetic in `matrix`. */
const BASE_PORT = 3100
/** Dev-mode fixtures: excluded from the production shards by playwright.config.ts, run elsewhere. */
export const DEV_ONLY = [
  'tests/ui/accessibility-controls.spec.ts',
  'tests/ui/accessibility-overlays.spec.ts',
]

/** Every spec file that belongs to the production shards, as paths relative to apps/web. */
export function specFiles(root = ROOT) {
  const dir = join(root, UI_DIR)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.spec.ts'))
    .sort()
    .map((f) => `tests/ui/${f}`)
    .filter((f) => !DEV_ONLY.includes(f))
}

/** Measured seconds per spec, plus how many measurements were usable. */
export function readTimings(root = ROOT) {
  const file = join(root, TIMINGS_FILE)
  if (!existsSync(file)) return { specs: {}, measured: 0, source: null }
  const json = JSON.parse(readFileSync(file, 'utf8'))
  const specs = {}
  for (const [spec, seconds] of Object.entries(json?.specs ?? {})) {
    if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0)
      specs[spec] = seconds
  }
  return { specs, measured: Object.keys(specs).length, source: json?.source ?? null }
}

function median(values) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Pack `specs` into `shards` buckets, longest measured first.
 *
 * @param {string[]} specs
 * @param {Record<string, number>} timings
 * @param {number} shards
 * @returns {{mode: 'balanced'|'fallback', unmeasured: number, include: {shard:number,port:number,args:string,seconds:number,specs:string[]}[]}}
 */
export function pack(specs, timings, shards = DEFAULT_SHARDS) {
  const unique = [...new Set(specs)]
  const measured = unique.map((s) => timings[s]).filter((v) => typeof v === 'number' && v > 0)
  const fallbackSeconds = median(measured)
  const balanced = measured.length > 0
  const count = Math.max(1, Math.min(shards, unique.length || shards))

  const buckets = Array.from({ length: count }, (_, i) => ({
    shard: i + 1,
    port: BASE_PORT + 1 + i,
    args: '',
    seconds: 0,
    specs: [],
  }))

  if (!balanced) {
    // No measurement: keep the file-order split the workflow has always used.
    for (const b of buckets) b.args = `--shard=${b.shard}/${count}`
    return { mode: 'fallback', unmeasured: unique.length, include: buckets }
  }

  const weighted = unique.map((spec) => ({ spec, seconds: timings[spec] ?? fallbackSeconds }))
  weighted.sort((a, b) => b.seconds - a.seconds || a.spec.localeCompare(b.spec))
  for (const { spec, seconds } of weighted) {
    // Cheapest bucket so far; ties go to the lowest shard number so the plan is deterministic.
    let target = buckets[0]
    for (const b of buckets) if (b.seconds < target.seconds) target = b
    target.specs.push(spec)
    target.seconds += seconds
  }

  for (const b of buckets) {
    b.specs.sort()
    b.seconds = Math.round(b.seconds * 10) / 10
    b.args = b.specs.join(' ')
  }

  const assigned = buckets.flatMap((b) => b.specs)
  if (assigned.length !== unique.length || new Set(assigned).size !== unique.length) {
    throw new Error(
      `shard plan would run ${assigned.length} of ${unique.length} specs, or a spec twice`,
    )
  }
  if (buckets.some((b) => !b.args)) throw new Error('a shard got no specs')

  return { mode: 'balanced', unmeasured: unique.length - measured.length, include: buckets }
}

/** The `strategy.matrix` value: only the fields the workflow uses. */
export function matrix(plan) {
  return {
    include: plan.include.map((b) => ({
      shard: b.shard,
      total: plan.include.length,
      port: b.port,
      args: b.args,
    })),
  }
}

function main() {
  const args = process.argv.slice(2)
  const opt = (flag) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const shards = Number(opt('--shards') ?? DEFAULT_SHARDS)
  const timings = readTimings()
  const plan = pack(specFiles(), timings.specs, shards)
  const value = matrix(plan)

  if (args.includes('--json')) {
    process.stdout.write(`${JSON.stringify(value)}\n`)
    return
  }

  const longest = Math.max(...plan.include.map((b) => b.seconds))
  const total = plan.include.reduce((a, b) => a + b.seconds, 0)
  console.log(
    `mode: ${plan.mode}${plan.mode === 'balanced' ? ` (${timings.measured} measured specs)` : ''}`,
  )
  if (plan.mode === 'balanced') {
    console.log(
      `balance: ${total.toFixed(0)}s of measured work over ${plan.include.length} shards, longest ${longest.toFixed(0)}s (${((longest / total) * 100).toFixed(0)}% of the work)`,
    )
    if (plan.unmeasured) console.log(`unmeasured specs: ${plan.unmeasured} (charged the median)`)
    for (const b of plan.include) {
      console.log(`  shard ${b.shard} port ${b.port}: ${b.seconds}s, ${b.specs.length} specs`)
    }
  } else {
    console.log(
      `no measurements yet: falling back to --shard=i/${plan.include.length} by file order`,
    )
  }

  if (args.includes('--github-output')) {
    const out = process.env.GITHUB_OUTPUT
    if (!out) throw new Error('--github-output needs GITHUB_OUTPUT')
    appendFileSync(out, `ui_matrix=${JSON.stringify(value)}\n`)
    appendFileSync(out, `ui_total=${value.include.length}\n`)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
