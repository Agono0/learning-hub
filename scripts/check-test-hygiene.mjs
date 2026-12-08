#!/usr/bin/env node
/**
 * Test hygiene check (spec 22/12 REL-1403, 22/16 REL-1804).
 *
 * Three rules a machine can hold the suite to:
 *
 *   1. A quarantined test is recorded with an owner, a reason and a deadline,
 *      and its file still exists. A quarantine without a way out is how a
 *      suite quietly stops testing anything (REL-1403).
 *   2. No test carries a real person's address. A fixture with a gmail address
 *      is either a copy of someone's data or a habit that will become one
 *      (REL-1804).
 *   3. Real clock and real randomness are reported per file, so the drift is
 *      visible. This one is a report, not a gate: the ratchet is a later
 *      change, and a noisy gate would be turned off within a week.
 *   4. The suite does not shrink without saying so. The count of test files is
 *      recorded in a repository file and the run fails when the tree holds
 *      fewer than the baseline: a file that was deleted, renamed, or moved off
 *      the runner's glob stops being collected, and nothing said how much had
 *      stopped running (#3047). Growth always passes, because a gate that goes
 *      red when someone adds a test is a gate people turn off; it prints the
 *      one command that raises the baseline instead.
 *
 * Usage: node scripts/check-test-hygiene.mjs [--today YYYY-MM-DD] [--update]
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkEntry } from './lib/quarantine-rules.mjs'

const TEST_ROOTS = ['packages', 'apps', 'tests']
const QUARANTINE_FILE = 'tests/quarantine.json'
const FILE_COUNT_BASELINE = 'tests/test-file-count-baseline.json'
const GATE_FILE = 'tests/gate-required.json'
const REAL_DOMAINS =
  /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|aol)\.(com|co\.uk|fr|de)\b/i
const CLOCK_RE = /\bDate\.now\(|\bnew Date\(\)|\bMath\.random\(/g

/** Every test file under the test roots, relative to `root`. */
export function testFiles(root) {
  const out = []
  const walk = (dir) => {
    let names = []
    try {
      names = readdirSync(dir).sort()
    } catch {
      return
    }
    for (const name of names) {
      if (name === 'node_modules' || name === 'dist' || name === '.next') continue
      const full = join(dir, name)
      const info = statSync(full)
      if (info.isDirectory()) walk(full)
      else if (/\.(test|spec)\.(ts|tsx|mjs)$/.test(name)) out.push(relative(root, full))
    }
  }
  for (const top of TEST_ROOTS) walk(join(root, top))
  return out
}

/**
 * The tests the gate job requires. A quarantine entry for one of these is
 * refused (REL-1403 rule 8). The list is a repository file so a change to it
 * is reviewed like code; if the file is absent, nothing is gate-required.
 */
export function gateRequired(root) {
  const file = join(root, GATE_FILE)
  if (!existsSync(file)) return new Set()
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch (err) {
    // Absent means nothing is gate-required, which the docblock documents. Present and unreadable
    // means the list is unknown, and reading that as "nothing is required" is how a quarantine
    // entry for a required test gets accepted.
    throw new Error(`check-test-hygiene: ${GATE_FILE} exists but could not be read: ${err.message}`)
  }
  const list = parsed?.required
  return new Set(Array.isArray(list) ? list : [])
}

/**
 * The number of test files the last accepted run recorded, or null when no baseline is committed.
 * The count is this check's own walk over the test roots, not a runner's collected count: it is the
 * one number a script can read without running the suite, and it moves exactly when a file stops
 * being a test file.
 */
export function recordedFileCount(root) {
  const file = join(root, FILE_COUNT_BASELINE)
  if (!existsSync(file)) return null
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch (err) {
    // Null means "no baseline committed" and the caller compares only when it is not null. A file
    // that exists but will not parse is a different fact: a baseline nobody can read, where both
    // the shrink and the growth comparison would be skipped and the run would pass.
    throw new Error(
      `check-test-hygiene: ${FILE_COUNT_BASELINE} exists but could not be read: ${err.message}`,
    )
  }
  const recorded = parsed?.files
  return typeof recorded === 'number' ? recorded : null
}

/** Validate the quarantine list against the rules in scripts/lib/quarantine-rules.mjs. */
export function checkQuarantine(root, today) {
  const file = join(root, QUARANTINE_FILE)
  if (!existsSync(file)) return { entries: [], violations: [] }
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    return {
      entries: [],
      violations: [{ file: QUARANTINE_FILE, reason: `is not valid JSON: ${error.message}` }],
    }
  }
  const entries = Array.isArray(parsed?.quarantined) ? parsed.quarantined : []
  const ctx = {
    today,
    fileExists: (f) => existsSync(join(root, f)),
    gateRequired: gateRequired(root),
  }
  const violations = []
  for (const entry of entries) {
    for (const found of checkEntry(entry, ctx)) {
      violations.push({ file: QUARANTINE_FILE, reason: found.reason, rule: found.rule })
    }
  }
  return { entries, violations }
}

/**
 * The full check: quarantine, real-person fixtures, the file count, and a clock/random report.
 * `ignoreFileCount` is for `--update`, which is the run that deliberately moves the baseline.
 */
export function checkHygiene(
  root,
  { today = new Date().toISOString().slice(0, 10), ignoreFileCount = false } = {},
) {
  const files = testFiles(root)
  const quarantine = checkQuarantine(root, today)
  const violations = [...quarantine.violations]
  const drift = []
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf8')
    const realAddress = REAL_DOMAINS.exec(text)
    if (realAddress) {
      violations.push({ file, reason: `fixture uses a real mail provider (${realAddress[0]})` })
    }
    const hits = text.match(CLOCK_RE)?.length ?? 0
    if (hits > 0) drift.push({ file, hits })
  }
  const baseline = recordedFileCount(root)
  if (!ignoreFileCount && baseline !== null && files.length < baseline) {
    violations.push({
      file: FILE_COUNT_BASELINE,
      reason: `the tree holds ${files.length} test files and the baseline records ${baseline}: ${baseline - files.length} stopped being collected. If the removal was intended, raise the count in the same change with node scripts/check-test-hygiene.mjs --update`,
    })
  }
  drift.sort((a, b) => b.hits - a.hits || a.file.localeCompare(b.file))
  return {
    files: files.length,
    baseline,
    violations,
    drift,
    quarantined: quarantine.entries.length,
  }
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const todayIndex = argv.indexOf('--today')
  const today = todayIndex >= 0 ? argv[todayIndex + 1] : new Date().toISOString().slice(0, 10)
  const update = argv.includes('--update')
  const result = checkHygiene(root, { today, ignoreFileCount: update })
  if (update && result.baseline !== result.files) {
    writeFileSync(
      join(root, FILE_COUNT_BASELINE),
      `${JSON.stringify({ files: result.files, recordedAt: today }, null, 2)}\n`,
    )
    console.log(`Baseline updated: ${result.baseline} -> ${result.files} test files.`)
  } else if (!update && result.baseline !== null && result.files > result.baseline) {
    console.log(
      `The suite grew: ${result.files} test files, baseline ${result.baseline}. Raise the baseline in the same change with node scripts/check-test-hygiene.mjs --update`,
    )
  }
  console.log(
    `Test hygiene: ${result.files} test files, ${result.quarantined} quarantined, ${result.drift.length} files touch the real clock or Math.random.`,
  )
  if (result.drift.length > 0) {
    console.log('Clock and randomness, worst first (report only, not a gate):')
    for (const row of result.drift.slice(0, 10))
      console.log(`  ${row.hits.toString().padStart(4)}  ${row.file}`)
  }
  if (result.violations.length === 0) {
    console.log('No violations.')
    return 0
  }
  console.error(`${result.violations.length} violation(s):`)
  for (const v of result.violations) console.error(`  ${v.file}: ${v.reason}`)
  return 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
