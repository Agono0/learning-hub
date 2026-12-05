#!/usr/bin/env node
/**
 * Perf harness: run one check several times, record the runs per commit, and summarise them
 * (spec 16.4, PRF-011 rules 1 to 4).
 *
 * What this is for. A single reading of a perf number is a coin toss dressed as a measurement, so the
 * harness runs the same check `--runs` times (5 by default, the count PRF-011 rule 3 names), records
 * every run with the device it ran on, and reduces them to a median and a spread. Rows whose runs
 * disagree by more than 15 percent are marked flaky and are never failed (rule 4).
 *
 *   node scripts/perf/run.mjs                                  # 5 runs of the eager-reach check
 *   node scripts/perf/run.mjs --runs 3 --label quick
 *   node scripts/perf/run.mjs --compare .artifacts/perf/<base-sha>.json
 *
 * What it does not do, said plainly, because the boxes here cannot: it does not run a production
 * build (next build is OOM-killed on a 2 GB box), so the check it runs is the static one that needs no
 * build, and the device it records is the box, not a device profile. It does not keep artifacts for
 * 90 days either - that is a CI artifact store (PRF-011 rule 2) and there is no workflow on our side.
 * The artifact lands under `.artifacts/perf/<sha>.json`, which is already gitignored, so a run leaves
 * the tree clean.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareRows, formatComparison, summarise } from './compare.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function arg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? (process.argv[index + 1] ?? fallback) : fallback
}

const runs = Number(arg('runs', '5'))
if (!Number.isInteger(runs) || runs < 2) {
  console.error('perf run: --runs must be a whole number of at least 2, so a spread exists')
  process.exit(2)
}

const label = arg('label', 'check:perf')
const command = arg('command', null)
const [file, ...commandArgs] = command
  ? command.split(' ')
  : ['scripts/check-perf-budget.mjs', '--strict']

const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
const outPath = resolve(ROOT, arg('out', join('.artifacts/perf', `${commit.slice(0, 9)}.json`)))

const device = {
  platform: process.platform,
  release: release(),
  arch: process.arch,
  cpu: cpus()[0]?.model?.trim() ?? 'unknown',
  cpuCount: cpus().length,
  memoryMb: Math.round(totalmem() / 1024 / 1024),
  node: process.version,
}

/**
 * One run of the check. The rows are read from the check's own report rather than invented here: the
 * pages scanned, the entries it found, and how many of those it printed as findings. A check whose
 * output shape changes stops reporting rows, which shows up as a missing row in the comparison rather
 * than as a silent zero.
 */
function runOnce() {
  const startedAt = Date.now()
  let stdout = ''
  let exitCode = 0
  try {
    stdout = execFileSync(process.execPath, [join(ROOT, file), ...commandArgs], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (error) {
    stdout = String(error.stdout ?? '')
    exitCode = typeof error.status === 'number' ? error.status : 1
  }
  const durationMs = Date.now() - startedAt
  const scanned = stdout.match(/(\d+) pages scanned, (\d+) entries/)
  const findings = stdout.split('\n').filter((line) => /^ {2}[!·] /.test(line)).length
  const rows = { durationMs }
  if (scanned) {
    rows.pages = Number(scanned[1])
    rows.entries = Number(scanned[2])
    rows.findings = findings
  }
  return { durationMs, exitCode, rows }
}

const startedAt = new Date().toISOString()
const measured = []
for (let index = 0; index < runs; index += 1) measured.push(runOnce())

const summary = summarise(measured.map((run) => run.rows))
const failedRuns = measured.filter((run) => run.exitCode !== 0).length
const artifact = {
  schema: 1,
  label,
  check: [file, ...commandArgs].join(' '),
  commit,
  startedAt,
  device,
  runs: measured.map((run, index) => ({
    index: index + 1,
    durationMs: run.durationMs,
    exitCode: run.exitCode,
    rows: run.rows,
  })),
  summary,
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify(artifact, null, 2)}\n`)

const lines = [
  `perf run: ${label} on ${commit.slice(0, 9)}, ${runs} runs, ${device.cpuCount} cpu, ${device.memoryMb} MB`,
]
for (const row of summary) {
  lines.push(
    `  ${row.flaky ? 'flaky    ' : 'measured '} ${row.name}: median ${row.median}, spread ${row.spreadPct}%`,
  )
}
if (failedRuns)
  lines.push(
    `FAIL ${failedRuns} of ${runs} runs exited non-zero; a failing check is not a flaky row`,
  )
lines.push(`artifact: ${outPath}`)
console.log(lines.join('\n'))

const comparePath = arg('compare', null)
let regressed = 0
if (comparePath) {
  const base = JSON.parse(readFileSync(resolve(ROOT, comparePath), 'utf8'))
  const rows = compareRows(base.summary, summary, {
    maxDeltaPct: Number(arg('max-delta-pct', '0')),
  })
  console.log('')
  console.log(
    formatComparison(rows, { baseLabel: base.commit ?? comparePath, currentLabel: commit }),
  )
  regressed = rows.filter((row) => row.verdict === 'regressed').length
}

if (failedRuns) process.exit(1)
if (regressed) process.exit(1)
