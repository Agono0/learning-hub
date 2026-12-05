#!/usr/bin/env node
/**
 * Motion-adoption guard.
 *
 * Flags UI that bypasses the motion system — the four ways it happens in this repo:
 *
 *   1. importing `framer-motion`, `gsap`, `@gsap/react` or `lenis` directly from app code
 *      instead of `@/motion` (the pre-existing files are baselined);
 *   2. importing `@/motion/story` statically, which would drag GSAP and Lenis into the
 *      initial chunk (it must go through `next/dynamic`);
 *   3. `transition-all` — the motion law bans it, and 300+ legacy occurrences are baselined;
 *   4. a `.tsx` file that is not baselined and never touches `@/motion`: new UI that was not
 *      registered with the motion system.
 *
 * It is a gate, not a report: `check:motion` in `check:members` runs it with `--strict`, so a
 * finding outside the baseline fails the run. It used to be advisory while 60+ PRs were in flight,
 * and that is how two findings and six stale baseline entries sat here unnoticed. Without
 * `--strict` it still prints the report and exits 0, which is what a lane wants mid-fix.
 *
 *   node scripts/check-motion-adoption.mjs            # report, exit 0
 *   node scripts/check-motion-adoption.mjs --strict   # gate, exit 1 on a finding or on slack
 *   node scripts/check-motion-adoption.mjs --write-baseline
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { reportSlack, slackEntries } from './lib/baseline-slack.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const WEB = join(ROOT, 'apps/web')
const BASELINE = join(ROOT, 'scripts/motion-baseline.json')
const strict = process.argv.includes('--strict')
const writeBaseline = process.argv.includes('--write-baseline')

/** Files allowed to import a motion library directly (the pre-system foundation + the kit). */
const MOTION_LIB_ALLOWED = [
  /^apps\/web\/src\/motion\//,
  /^apps\/web\/src\/lib\/motion\.tsx$/,
  /^apps\/web\/src\/lib\/gsap\.ts$/,
  /^apps\/web\/src\/lib\/useGsap[A-Za-z]*\.ts$/,
  /^apps\/web\/src\/ui\//,
]

/** Files allowed to import the story module statically (it is the story module itself). */
const STORY_ALLOWED = [/^apps\/web\/src\/motion\//]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(tsx|ts)$/.test(name)) out.push(path)
  }
  return out
}

const files = walk(join(WEB, 'app')).concat(walk(join(WEB, 'src')))
const relative = (file) => file.slice(ROOT.length + 1)
const source = new Map(files.map((file) => [relative(file), readFileSync(file, 'utf8')]))

/** Files added on this branch, relative to the base commit. Empty when git cannot answer
 * (no base, shallow clone, not a repo), in which case rule 4 simply does not run. */
function addedFiles() {
  const base = process.env.CI_BASE || 'origin/main'
  try {
    const out = execFileSync('git', ['diff', '--diff-filter=A', '--name-only', `${base}...HEAD`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return new Set(
      out
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    )
  } catch {
    return new Set()
  }
}

const added = addedFiles()
const findings = []
for (const [path, code] of source) {
  const allowedLib = MOTION_LIB_ALLOWED.some((re) => re.test(path))
  if (!allowedLib && /from '(framer-motion|gsap(\/[^']*)?|@gsap\/react|lenis)'/.test(code)) {
    findings.push({ rule: 'direct-motion-import', path })
  }
  const allowedStory = STORY_ALLOWED.some((re) => re.test(path))
  if (!allowedStory && /from '@\/motion\/story'/.test(code)) {
    findings.push({ rule: 'static-story-import', path })
  }
  if (/transition-all/.test(code)) findings.push({ rule: 'transition-all', path })
  // Rule 4 is scoped to files this branch ADDS (see below), so it never fires on the
  // existing 700+ files and needs no baseline entry per file.
  const isSystemFile = MOTION_LIB_ALLOWED.some((re) => re.test(path))
  if (
    added.has(path) &&
    path.endsWith('.tsx') &&
    !isSystemFile &&
    !code.includes('@/motion') &&
    !/motionSurface|MOTION_SURFACES/.test(code)
  ) {
    findings.push({ rule: 'unregistered-ui', path })
  }
}

const baseline = writeBaseline
  ? {
      generatedAt: new Date().toISOString().slice(0, 10),
      files: [...new Set(findings.map((f) => f.path))].sort(),
    }
  : JSON.parse(readFileSync(BASELINE, 'utf8'))

if (writeBaseline) {
  writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`)
  console.log(`motion: baseline written with ${baseline.files.length} files`)
  process.exit(0)
}

const known = new Set(baseline.files)
const fresh = findings.filter((f) => !known.has(f.path))
const staleFiles = slackEntries(
  known,
  findings.map((f) => f.path),
)
const byRule = new Map()
for (const finding of fresh) {
  const list = byRule.get(finding.rule) ?? []
  list.push(finding.path)
  byRule.set(finding.rule, list)
}

const total = fresh.length
console.log(`motion: ${total} new finding(s) outside the ${baseline.files.length}-file baseline`)
for (const [rule, paths] of byRule) {
  console.log(`\n  ${rule} (${paths.length})`)
  for (const path of paths.slice(0, 25)) console.log(`    ${path}`)
  if (paths.length > 25) console.log(`    … ${paths.length - 25} more`)
}
if (total === 0) console.log('  nothing to do — every scanned file is registered or baselined')

const slackFound = reportSlack({
  gate: 'motion',
  entries: staleFiles,
  command: 'node scripts/check-motion-adoption.mjs --write-baseline',
  unit: 'baselined file(s)',
})
if (strict && (total > 0 || slackFound)) {
  console.error('\nmotion: failing because --strict is on')
  process.exit(1)
}
