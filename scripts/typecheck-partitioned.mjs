#!/usr/bin/env node
/**
 * Partitioned typecheck for a project that does not fit one tsc program on a small box.
 *
 *   node scripts/typecheck-partitioned.mjs <project-dir> [--max-files=150] [--rss-limit-mb=1600]
 *                                          [--only=<regex> | --files-from=<list>] [--types=a,b] [--strict-exit]
 *
 * Why: the whole-project native `tsc -p packages/core` is killed by the kernel on a 2 GB box
 * (exit 137, ~1.8 GB RSS, before it prints anything). A single program pays for every file it
 * checks at once. Checking the same files in small groups, each its own program, peaks far lower
 * because only the group is checked (imports are still read, but not re-checked).
 *
 * How: the project's own resolved file list (`tsc -p <dir> --showConfig`) is sorted and cut into
 * runs of at most --max-files files, so a run is mostly one directory. Each run gets a files-only
 * config written inside the project (so `types` resolve the way the project's own run resolves
 * them), its own compiler process, and a poll of that process's peak RSS from /proc. A run whose
 * RSS passes --rss-limit-mb is killed by this script and reported as "did-not-fit" with the number,
 * and a run killed by a signal is reported with the signal's name. Neither is ever read as a pass.
 *
 * Exit codes: 0 every partition clean and the union covers the project; 1 type errors; 2 setup
 * error; 3 partial run (--only) under --strict-exit, or files no partition covered; 4 a partition
 * did not fit or was killed. When several apply: 1, then 4, then 3.
 *
 * Limit that stays: partitions are separate programs, so a duplicate global declaration across
 * partitions is invisible, and an error in a shared imported file is only reported by the
 * partitions that check that file (it is deduplicated in the summary).
 */
import { spawn, spawnSync } from 'node:child_process'
import { constants as osConstants } from 'node:os'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const argv = process.argv.slice(2)
const flag = (name, dflt) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : dflt
}
const projectArg = argv.find((a) => !a.startsWith('--'))
if (!projectArg) {
  console.error('usage: typecheck-partitioned.mjs <project-dir> [--max-files=N] [--rss-limit-mb=N] [--only=regex] [--types=a,b] [--strict-exit]')
  process.exit(2)
}
const maxFiles = Number(flag('max-files', '150'))
const rssLimitMb = Number(flag('rss-limit-mb', '1600'))
const only = flag('only', '')
const typesOverride = flag('types', '')
const filesFrom = flag('files-from', '')
const strict = argv.includes('--strict-exit')
const dir = resolve(projectArg)

const tsc = [
  join(root, 'node_modules', 'typescript7', 'node_modules', `@typescript/typescript-${process.platform}-${process.arch}`, 'lib', 'tsc'),
  join(root, 'node_modules', '@typescript', `typescript-${process.platform}-${process.arch}`, 'lib', 'tsc'),
].find((p) => existsSync(p))
if (!tsc) {
  console.error('typecheck-partitioned: no native tsc binary found under node_modules/@typescript')
  process.exit(2)
}

const show = spawnSync(tsc, ['-p', join(dir, 'tsconfig.json'), '--showConfig'], { encoding: 'utf8', maxBuffer: 1 << 28 })
let shown
try {
  shown = JSON.parse(show.stdout)
} catch {
  console.error(`typecheck-partitioned: --showConfig gave no JSON (exit ${show.status}): ${show.stderr.slice(0, 300)}`)
  process.exit(2)
}
const options = { ...shown.compilerOptions, noEmit: true, incremental: false, declaration: false, skipLibCheck: true }
delete options.plugins
if (typesOverride) options.types = typesOverride.split(',')
const all = [...new Set(shown.files.map((f) => (f.startsWith('./') ? join(dir, f.slice(2)) : f)))].sort()
if (all.length === 0) {
  console.error('typecheck-partitioned: the project resolved no files')
  process.exit(2)
}

const wanted = filesFrom ? new Set(readFileSync(filesFrom, 'utf8').split('\n').filter(Boolean).map((f) => resolve(root, f))) : null
const chosen = wanted ? all.filter((f) => wanted.has(f)) : only ? all.filter((f) => new RegExp(only).test(f)) : all
const partitions = []
for (let i = 0; i < chosen.length; i += maxFiles) partitions.push(chosen.slice(i, i + maxFiles))

/** Peak RSS of one child, polled from /proc (VmHWM), killed when it passes the budget. */
function runOne(index, files) {
  return new Promise((done) => {
    const cfg = join(dir, `tsconfig.gate-part-${process.pid}-${index}.json`)
    writeFileSync(cfg, JSON.stringify({ compilerOptions: options, files }))
    const started = Date.now()
    const child = spawn(tsc, ['-p', cfg, '--singleThreaded'], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let peak = 0
    let overBudget = false
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    const poll = setInterval(() => {
      try {
        const m = /VmHWM:\s+(\d+) kB/.exec(readFileSync(`/proc/${child.pid}/status`, 'utf8'))
        if (m) peak = Math.max(peak, Math.round(Number(m[1]) / 1024))
        if (peak > rssLimitMb && !overBudget) {
          overBudget = true
          child.kill('SIGKILL')
        }
      } catch {
        /* process already gone */
      }
    }, 25)
    child.on('close', (code, signal) => {
      clearInterval(poll)
      rmSync(cfg, { force: true })
      done({ index, files, out, peak, code, signal, overBudget, wall: (Date.now() - started) / 1000 })
    })
  })
}

const errors = new Set()
let typeErr = false
let killed = false
let maxPeak = 0
const t0 = Date.now()
console.log(`project=${dir} files=${all.length} partitions=${partitions.length} max-files=${maxFiles} rss-limit=${rssLimitMb}MB tsc=${tsc.slice(root.length + 1)}`)
/** A partition over the RSS budget is split in half and retried; one file alone over the budget is
 * reported by name as did-not-fit. Splitting costs wall time only, never coverage. */
async function runAdaptive(label, files) {
  const r = await runOne(label, files)
  if ((r.overBudget || r.signal) && files.length > 1) {
    const mid = Math.ceil(files.length / 2)
    console.log(`partition=${label} files=${files.length} peakRSS>${rssLimitMb}MB over budget, splitting in two`)
    return [...(await runAdaptive(`${label}a`, files.slice(0, mid))), ...(await runAdaptive(`${label}b`, files.slice(mid)))]
  }
  return [r]
}
let ran = 0
for (let i = 0; i < partitions.length; i++) {
  for (const r of await runAdaptive(`${i + 1}`, partitions[i])) {
    ran++
    maxPeak = Math.max(maxPeak, r.peak)
    const lines = r.out.split('\n').filter((l) => /error TS/.test(l))
    let verdict
    if (r.overBudget) {
      killed = true
      verdict = `DID-NOT-FIT: this file alone passed the ${rssLimitMb}MB budget (${r.files[0]}). That says nothing about the code.`
    } else if (r.signal) {
      killed = true
      verdict = `KILLED by ${r.signal} (exit ${128 + (osConstants.signals[r.signal] ?? 0)}), usually the out-of-memory killer. That says nothing about the code.`
    } else if (r.code !== 0) {
      typeErr = true
      verdict = `exit ${r.code}, ${lines.length} error line(s)`
      if (lines.length === 0) verdict += ` and no TS diagnostics: ${r.out.trim().slice(0, 200)}`
    } else verdict = 'ok'
    for (const l of lines) errors.add(l)
    const first = r.files[0].slice(dir.length + 1)
    console.log(`partition=${r.index} files=${r.files.length} from=${first} wall=${r.wall.toFixed(1)}s peakRSS=${r.peak}MB ${verdict}`)
  }
}
for (const e of errors) console.log(e)
const partial = chosen.length < all.length
const covered = chosen.length
console.log(
  `verdict: ${typeErr ? 'TYPE ERRORS' : killed ? 'DID NOT FINISH' : partial ? 'PARTIAL (clean)' : 'CLEAN'} | covered ${covered}/${all.length} project files | programs run ${ran} | unique errors ${errors.size} | max peak ${maxPeak}MB | wall ${((Date.now() - t0) / 1000).toFixed(1)}s`,
)
if (typeErr) process.exit(1)
if (killed) process.exit(4)
if (partial && strict) {
  console.log('strict-exit: this run did not cover the whole project, so it is not a pass.')
  process.exit(3)
}
process.exit(0)
