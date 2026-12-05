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
 *
 * Usage: node scripts/check-test-hygiene.mjs [--today YYYY-MM-DD]
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkEntry } from './lib/quarantine-rules.mjs'

const TEST_ROOTS = ['packages', 'apps', 'tests']
const QUARANTINE_FILE = 'tests/quarantine.json'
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
  try {
    const list = JSON.parse(readFileSync(file, 'utf8'))?.required
    return new Set(Array.isArray(list) ? list : [])
  } catch {
    return new Set()
  }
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

/** The full check: quarantine, real-person fixtures, and a clock/random report. */
export function checkHygiene(root, { today = new Date().toISOString().slice(0, 10) } = {}) {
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
  drift.sort((a, b) => b.hits - a.hits || a.file.localeCompare(b.file))
  return { files: files.length, violations, drift, quarantined: quarantine.entries.length }
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const todayIndex = argv.indexOf('--today')
  const today = todayIndex >= 0 ? argv[todayIndex + 1] : new Date().toISOString().slice(0, 10)
  const result = checkHygiene(root, { today })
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
