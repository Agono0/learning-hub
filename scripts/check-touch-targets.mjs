/**
 * Touch-target ratchet - run via `npm run check:touch-targets`.
 *
 * Counts hand-written controls (<button>, <a href>, <Link>, <summary>), native inputs and
 * role= controls under apps/web whose box is under 44px and never grows it on a coarse pointer.
 * The box is a fixed class, or padding around an icon; an unsized checkbox is measured by its
 * wrapping label (#3931). Compares per-file counts with
 * scripts/touch-targets-baseline.json: a file may not get worse, and a new file
 * starts at 0. Fewer is fine: run with --update to lower the baseline. `--update` refuses to raise an
 * entry unless `--allow-increase` is passed, so rerunning it cannot quietly baseline a regression.
 * Rules live in scripts/touch-targets-rules.ts; the floors they apply are product code, at
 * packages/core/src/touch-targets.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gateRoot, missingBaselinePaths } from './lib/baseline-paths.mjs'
import { findSmallTouchTargets } from './touch-targets-rules.ts'
import { reportSlack, slackCounts } from './lib/baseline-slack.mjs'

const root = gateRoot(dirname(dirname(fileURLToPath(import.meta.url))))
const BASELINE = join(root, 'scripts', 'touch-targets-baseline.json')
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])

/** Per-file finding lists, keyed by repo-relative path. */
export function scan(dir = join(root, 'apps', 'web')) {
  const out = {}
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.tsx$/.test(e.name)) {
        const found = findSmallTouchTargets(readFileSync(p, 'utf8'))
        if (found.length) out[relative(root, p).split('\\').join('/')] = found
      }
    }
  }
  walk(dir)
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
  const found = scan()
  const counts = Object.fromEntries(Object.entries(found).map(([f, l]) => [f, l.length]))
  if (process.argv.includes('--update')) {
    const previous = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
    const raised = regressions(counts, previous)
    if (raised.length && !process.argv.includes('--allow-increase')) {
      console.error(
        `refusing to raise the touch-target baseline: ${raised.length} file(s) would record more small controls than it allows.`,
      )
      for (const r of raised) console.error(`  ${r.file}: baseline ${r.was}, now ${r.now}`)
      console.error(
        'Fix the controls: give each a base box of at least 24px (h-6 w-6 on the control, or py-0.5 on the label wrapping a checkbox). The coarse floor alone does not clear a below-wcag-minimum finding, which is read off the fine-pointer box.',
      )
      console.error(
        'Then add [@media(pointer:coarse)]:min-h-11 for the 44px touch floor, and min-w-11 too for icon-only controls, or use IconButton/Button, which already do both.',
      )
      console.error(
        'A reviewed change that must record more passes --allow-increase; the ratchet is not lowered by rerunning it.',
      )
      process.exit(1)
    }
    const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    console.log(
      `baseline written: ${Object.keys(sorted).length} files, ${Object.values(sorted).reduce((a, b) => a + b, 0)} controls`,
    )
    for (const r of raised)
      console.error(`raised ${r.file}: ${r.was} -> ${r.now} (--allow-increase)`)
    process.exit(0)
  }
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
  const bad = regressions(counts, baseline)
  const stale = missingBaselinePaths(root, Object.keys(baseline))
  if (stale.length) {
    console.error(
      `${stale.length} baseline entr${stale.length === 1 ? 'y names a file that does' : 'ies name files that do'} not exist; a stale entry absorbs a future finding in that path. Remove from scripts/touch-targets-baseline.json:`,
    )
    for (const f of stale) console.error(`  ${f}`)
  }
  if (bad.length) {
    for (const r of bad) {
      console.error(`${r.file}: ${r.now} small controls (baseline ${r.was})`)
      for (const f of found[r.file])
        console.error(`  line ${f.line} <${f.tag}> ${f.token} = ${f.px}px (${f.kind})`)
    }
    console.error(
      'A base box of at least 24px (h-6 w-6 on the control, or py-0.5 on the label wrapping a checkbox) plus [@media(pointer:coarse)]:min-h-11 for the 44px touch floor clears these; add min-w-11 too for icon-only controls, or use IconButton/Button.',
    )
  }
  const slackFound = reportSlack({
    gate: 'touch targets',
    entries: slack(counts, baseline),
    command: 'node scripts/check-touch-targets.mjs --update',
    unit: 'baselined control(s)',
  })
  if (bad.length || stale.length || slackFound) process.exit(1)
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  console.log(
    `touch targets ok: ${total} legacy small controls in ${Object.keys(counts).length} files, none new`,
  )
}
