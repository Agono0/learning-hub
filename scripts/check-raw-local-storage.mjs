/**
 * Raw-localStorage ratchet - run via `npm run check:raw-local-storage`.
 *
 * `apps/web/src/lib/device-storage.ts` exists because `localStorage.setItem` throws on a full device
 * (`QuotaExceededError`) and on blocked storage (private mode, a locked-down profile). The wrapper
 * returns `false` and records the failure for the shell's notice. A write that calls
 * `localStorage.setItem` directly loses that: the write fails silently, the person's input is gone,
 * and nothing tells them.
 *
 * #5662 fixed the twelve files its audit named. The class it described was the other ninety-four
 * files, so this gate holds the count: a file may not get worse, a new file starts at 0, and the
 * count only shrinks. Convert a group of files, run with --update, and the allowance drops in the
 * same pull request (#6465).
 *
 * Scope, named rather than assumed: `apps/web/src` and `apps/web/app`, `.ts` and `.tsx`, skipping
 * `node_modules`, `.next`, `out`, `dist`, `tests`, and every `render-preview` path. The harness is
 * not the product, and a gate that counted it would hold the product's number hostage to a fixture.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gateRoot, missingBaselinePaths } from './lib/baseline-paths.mjs'
import { reportSlack, slackCounts } from './lib/baseline-slack.mjs'

const root = gateRoot(dirname(dirname(fileURLToPath(import.meta.url))))
const BASELINE = join(root, 'scripts', 'raw-local-storage-baseline.json')
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', 'tests'])
const CALL = 'localStorage.setItem('

/** Per-file call counts, keyed by repo-relative path. */
export function scan(dirs = ['apps/web/src', 'apps/web/app']) {
  const out = {}
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (p.split(/[\\/]/).includes('render-preview')) continue
      if (e.isDirectory()) {
        walk(p)
      } else if (/\.tsx?$/.test(e.name)) {
        const text = readFileSync(p, 'utf8')
        let count = 0
        let at = text.indexOf(CALL)
        while (at !== -1) {
          count += 1
          at = text.indexOf(CALL, at + CALL.length)
        }
        if (count) out[relative(root, p).split('\\').join('/')] = count
      }
    }
  }
  for (const d of dirs) walk(join(root, d))
  return out
}

/** Files whose count rose above the baseline (a missing baseline entry is 0). */
export function regressions(counts, baseline) {
  return Object.entries(counts)
    .filter(([f, n]) => n > (baseline[f] ?? 0))
    .map(([f, n]) => ({ file: f, now: n, was: baseline[f] ?? 0 }))
}

/** Files whose count fell below the baseline: allowance the tree no longer needs. */
export function slack(counts, baseline) {
  return slackCounts(baseline, counts)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const counts = scan()
  if (process.argv.includes('--update')) {
    const entries = Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))
    const sorted = Object.fromEntries(entries)
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    const total = entries.reduce((sum, [, n]) => sum + n, 0)
    console.log(`baseline written: ${entries.length} files, ${total} raw writes`)
    process.exit(0)
  }
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
  const bad = regressions(counts, baseline)
  const stale = missingBaselinePaths(root, Object.keys(baseline))
  if (stale.length) {
    console.error(
      `${stale.length} baseline entr${stale.length === 1 ? 'y names a file that does' : 'ies name files that do'} not exist; a stale entry absorbs a future finding in that path. Remove these from scripts/raw-local-storage-baseline.json:`,
    )
    for (const f of stale) console.error(`  ${f}`)
  }
  if (bad.length) {
    for (const r of bad) console.error(`${r.file}: ${r.now} raw write(s) (baseline ${r.was})`)
    console.error(
      'Use device-storage.ts (its setItem returns false and records the failure for the shell notice) instead of localStorage.setItem.',
    )
  }
  const slackFound = reportSlack({
    gate: 'raw localStorage',
    entries: slack(counts, baseline),
    command: 'node scripts/check-raw-local-storage.mjs --update',
    unit: 'raw write(s)',
  })
  if (bad.length || stale.length || slackFound) process.exit(1)
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const files = Object.keys(counts).length
  console.log(`raw localStorage ok: ${total} raw writes in ${files} files, none new`)
}
