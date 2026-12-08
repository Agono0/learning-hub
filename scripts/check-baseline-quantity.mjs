#!/usr/bin/env node
/**
 * Every committed baseline file has to say what it counts, what measured it, and how a check
 * compares it (#5213).
 *
 * A baseline is a number a gate compares against. When the number cannot be traced to a quantity and
 * a measurement, nothing can tell a live baseline from a stale one, and the gate passes for the wrong
 * reason. That is the shape of three findings in one week: #5161 (two guards that could not see a
 * merged baseline), #5736 (a route-bytes baseline 35 hours and 334,545 KB out of date), and #4932
 * (a generated file counted by nobody).
 *
 * The registry is `scripts/baseline-quantities.json`, and every file in the tree whose name says
 * baseline, allowlist, budget or ceiling has to be in one of its three parts. Silence is the one
 * thing this check does not accept:
 *
 *   baselines     one entry per record - the quantity, its unit, the units the file holds, the shape
 *                 of the file, the script or test that measures it, the command that re-measures it,
 *                 the date the number was measured, and `compared`, which says how a check uses the
 *                 record: `per-entry` (each entry against a fresh measurement), `aggregate` (one
 *                 total or one ceiling per category), `both`, or `zero-tolerance` (an empty record
 *                 that a check fails on any finding against).
 *   unstated      a baseline that cannot state a quantity, with the reason and the issue holding it.
 *                 Printed on every run and counted in the summary, never folded into a pass: a
 *                 reader sees it, which is the whole point of naming it instead of leaving it silent.
 *   notARatchet   a file whose name says baseline and which is not one - a migration, a vendored
 *                 fixture, the program that writes a baseline. Listed with the reason so the next
 *                 reader does not have to work it out again.
 *
 * `count` is the one thing this check does not enforce. It records the number the file held when the
 * entry was last looked at, and a difference from the file today is printed as a reading - "465
 * values now, 1296 when last looked at on 2026-12-08" - not as a finding (#7263). The file already
 * holds its own count, and the ratchet that matters, that a baseline may only shrink, lives in the
 * gate that owns the file, where it fails on a real regression instead of on a refresh. A number
 * that has to be hand-updated every time a lane legitimately changes a file is a chore, and a chore
 * teaches people to run --write without reading, which is how a gate goes green without looking.
 *
 * The check enforces five things, each of which can fail:
 *
 *   1. every baseline file in the tree is registered, unstated, or named as not a ratchet, and every
 *      one of those entries still names a file that exists
 *   2. the entry names a quantity and a unit, both non-empty, and a `compared` this check knows
 *   3. `measuredBy` is a path that exists
 *   4. `measured` is the date the number was measured and `command` is the exact invocation that
 *      measured it, so a reader can re-run the command and a rebase cannot invalidate the record.
 *      A commit sha cannot do this job: it stops existing the moment a branch is rebased, which made
 *      a correct baseline unlandable (#5859) and, from the other side, let an unverifiable one
 *      through when the sha existed only in a working copy. A date and a command outlive both.
 *      The age in days is printed, because a number nobody re-measured is not wrong, it is
 *      unverified, and that is a different and faster diagnosis than "this baseline is wrong"
 *      (#5213).
 *   5. where an entry names an `aggregate` - the total a map of rows adds up to - the sum of the rows
 *      in the file is that number, and it is DERIVED here rather than recorded. A recorded copy was
 *      the defect #5213 kept finding: it can only ever go stale against the rows it duplicates, and
 *      the route-bytes one sat 4,781,598 B over its own 294 rows while the rows were the truth. The
 *      per-route total drift guard lives in check-route-bytes.mjs, which compares a measurement
 *      against the rows; this file only refuses a registry entry that names a path which is not a map
 *      of numbers, and a `recorded` that should not be there.
 *
 * It is deliberately not a style check: it cannot judge whether a quantity is the right one. It can
 * only refuse a baseline that will not say.
 *
 *   node scripts/check-baseline-quantity.mjs           # report and exit 1 on a finding
 *   node scripts/check-baseline-quantity.mjs --list    # every entry, for a reader
 *   node scripts/check-baseline-quantity.mjs --write   # record each file's count as the number
 *                                                      # last looked at, dated today
 *   node scripts/check-baseline-quantity.mjs --restamp=scripts/x-baseline.json
 *                                                      # I ran this entry's command today
 *
 * `--write` takes the count from each baseline file, and the aggregate too where the entry records
 * one, so no human edits a number, and it moves that entry's date only when a number actually
 * changed - a number that changed was measured by definition. It refuses to run when a baseline
 * file has no entry, an entry's `measuredBy` is missing, or an entry has no `command`: refreshing a
 * number nobody can re-measure would record a measurement that cannot be repeated. It prints every
 * entry it changed, so the diff is reviewable. It writes no aggregate: the total is derived from
 * the rows on every run, so an entry that recorded one is a finding, and a writer that refreshed one
 * would write a number this check then reports.
 *
 * `--restamp` is the only way a date moves while the number stays the same, and it says so out
 * loud: a person ran that entry's recorded command today and the number came back identical.
 * Reading a file is not running its command, so `--write` must never advance a date by itself. It
 * used to advance every entry whose date was not today, which is the quiet restamping the date and
 * the command exist to prevent: the age column then says a number was measured today when nothing
 * measured it.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// `LH_BASELINE_ROOT` lets the test run this script against a fixture tree, so the write path - the
// one that records numbers - has cases of its own instead of being exercised only on the real tree.
const root = process.env.LH_BASELINE_ROOT
  ? resolve(process.env.LH_BASELINE_ROOT)
  : dirname(dirname(fileURLToPath(import.meta.url)))
const REGISTRY = join(root, 'scripts/baseline-quantities.json')
const REGISTRY_NAME = 'scripts/baseline-quantities.json'

/**
 * Directories the walk does not enter. Every one holds installed packages, build output, or a
 * coverage report: a file named baseline in there was written by a tool this run, not by a person.
 */
const SKIP = new Set([
  '.cache',
  '.git',
  '.next',
  '.turbo',
  '.unit-c8',
  '.vercel',
  '.worker7',
  'coverage',
  'dist',
  'node_modules',
  'out',
])

/**
 * Directories whose path, not whose name, is build output: the Rust target tree and the Tauri
 * project it generates are full of files a build wrote, and the vendored directory under
 * `apps/web/public` is third-party code. A baseline in any of them would be an artefact of this
 * run, not a record a person reviews.
 */
const SKIP_PATHS = new Set([
  'apps/native/src-tauri/gen',
  'apps/native/src-tauri/target',
  'apps/web/public/vendor',
])

/**
 * A file this check reads: its name says what kind of record it is and its extension says data, not
 * a picture. `baseline` is the whole word family and may be a TypeScript module, because the
 * observability records are modules. `allowlist`, `budget` and `ceiling` are data files only: a
 * source module called `budget.ts` is domain code, not a record a person reviews, and treating it
 * as one would put every app module in the registry.
 */
const NAMED_BASELINE = /baseline/i
const NAMED_RECORD = /baseline|allowlist|allow-list|budget|ceiling/i
const DATA_FILE = /\.(json|ts|cjs|md)$/i
const RECORD_FILE = /\.(json|cjs)$/i

/** Whether a file in the tree is a record this check has to account for. */
const isRecord = (name) =>
  NAMED_BASELINE.test(name)
    ? DATA_FILE.test(name)
    : NAMED_RECORD.test(name) && RECORD_FILE.test(name)

/** Every baseline-shaped file under `dir`, relative to the root, sorted. */
function discover(dir, found = []) {
  let entries = []
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return found
  }
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    const relativePath = relative(root, path).split('\\').join('/')
    if (entry.isDirectory() && SKIP_PATHS.has(relativePath)) continue
    if (entry.isDirectory()) discover(path, found)
    else if (isRecord(entry.name)) {
      const file = relative(root, path).split('\\').join('/')
      if (file !== REGISTRY_NAME) found.push(file)
    }
  }
  return found.sort()
}

/**
 * How a check compares the record with a fresh measurement. The registry has to pick one, because
 * "recorded" and "compared" are different states: `recorded-only` is a number that states what it
 * measured and that nothing re-measures any more, and it needs a `whyUncompared` beside it.
 */
const COMPARED = new Set(['per-entry', 'aggregate', 'both', 'zero-tolerance', 'recorded-only'])

/** Metadata keys that are not units. Anything else in a map-shaped baseline counts as one unit. */
const META = new Set([
  '_why',
  'acceptedFiles',
  'acceptedFilesWhat',
  'byShape',
  'ceiling',
  'ceilingRule',
  'command',
  'esbuild',
  'filesWithFindings',
  'generatedAt',
  'literalOnlyLanes',
  'literalOnlyLanesNote',
  'measured',
  'measuredAt',
  'measuredBy',
  'measuredOn',
  'multiMounted',
  'note',
  'occurrences',
  'quantity',
  'reasons',
  'recordedAt',
  'schemaVersion',
  'scope',
  'shape',
  'testFacing',
  'testFacingWhat',
  'unreachable',
  'unit',
  'unitNote',
])

/** A dotted path into a loaded record. `''` is the record itself. */
const at = (value, path) =>
  path
    ? path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), value)
    : value

const countKeys = (object) =>
  object && typeof object === 'object'
    ? Object.keys(object).filter((k) => !META.has(k)).length
    : null

/**
 * The units a file holds, by the shape the registry says it has. A shape that does not read the
 * file returns null, which is a finding: the registry is describing a different file.
 */
function units(data, entry) {
  const path = entry.path
  switch (entry.shape) {
    case 'array':
      return Array.isArray(data) ? data.length : null
    case 'map':
      return countKeys(at(data, path))
    case 'number': {
      const value = at(data, path ?? 'value')
      return typeof value === 'number' ? value : null
    }
    case 'groups': {
      const groups = at(data, path ?? 'entries')
      if (!groups || typeof groups !== 'object' || Array.isArray(groups)) return null
      return Object.values(groups).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0)
    }
    case 'ts-export': {
      if (entry.countFrom === 'keys') return countKeys(data)
      if (entry.countFrom === 'keysOf') return countKeys(at(data, entry.path))
      if (entry.countFrom === 'value') {
        const value = at(data, entry.path)
        return typeof value === 'number' ? value : null
      }
      return null
    }
    case 'entries':
    case 'routes':
    case 'accepted':
    case 'modules':
    case 'components':
    case 'files':
    case 'keys':
    case 'missing':
    case 'mutating': {
      if (Array.isArray(data)) return data.length
      const value = at(data, path ?? entry.shape)
      if (!value || typeof value !== 'object') return null
      return Array.isArray(value) ? value.length : countKeys(value)
    }
    default:
      return null
  }
}

/** The total a recorded map of rows adds up to, for an entry that records one. */
function aggregateOf(data, entry) {
  const rows = at(data, entry.aggregate.path)
  if (!rows || typeof rows !== 'object' || Array.isArray(rows)) return null
  const numbers = Object.values(rows).filter((v) => typeof v === 'number')
  // An empty map is a zero, not a shape this cannot read: a baseline that records no rows records
  // a total of nothing, and saying so is the difference between "measured zero" and "never measured".
  return numbers.reduce((a, b) => a + b, 0)
}

/**
 * The record a file holds: parsed JSON, or the export a TypeScript baseline writes its counts into.
 * A `.ts` baseline is imported rather than parsed, because the number lives in the module and a
 * regex over source is a second, worse implementation of the same read.
 */
async function load(file, entry) {
  const path = join(root, file)
  if (entry.shape === 'ts-export') {
    const module = await import(pathToFileURL(path).href)
    const value = module[entry.export]
    if (value === undefined) throw new Error(`no export named ${entry.export}`)
    return value
  }
  return JSON.parse(readFileSync(path, 'utf8'))
}

/** The day a number was measured, and today, both as `YYYY-MM-DD` in the same clock. */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const today = new Date().toISOString().slice(0, 10)
/** How many days ago a date was, or null when it is not a date. */
const daysSince = (day) => {
  if (!ISO_DAY.test(day ?? '')) return null
  const then = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(then)) return null
  return Math.floor((Date.parse(`${today}T00:00:00Z`) - then) / 86_400_000)
}

const doc = JSON.parse(readFileSync(REGISTRY, 'utf8'))
const registry = doc.baselines ?? {}
const unstated = doc.unstated ?? {}
const notARatchet = doc.notARatchet ?? {}
const onDisk = discover(root)
const known = new Set([
  ...Object.keys(registry),
  ...Object.keys(unstated),
  ...Object.keys(notARatchet),
])

const findings = []
/** Counts that moved since the entry was last looked at. Printed, never a finding (#7263). */
const readings = []
/** Rules that could not look: named, counted, and never a pass. */
const unrunnable = []

for (const file of onDisk) {
  if (known.has(file)) continue
  findings.push(
    `${file}: no entry in scripts/baseline-quantities.json - a baseline that does not say what it counts cannot be told from a stale one, and one that cannot say is named in "unstated" with the reason`,
  )
}
for (const file of known) {
  if (onDisk.includes(file)) continue
  findings.push(`${file}: registered but not in the tree - remove the entry or restore the file`)
}
for (const [file, entry] of Object.entries({ ...unstated, ...notARatchet })) {
  if (!entry.reason || typeof entry.reason !== 'string' || entry.reason.trim() === '')
    findings.push(`${file}: named in the registry with no reason`)
  if (!existsSync(join(root, file))) continue
  if (entry.quantity !== undefined)
    findings.push(`${file}: is in "unstated" or "notARatchet" and carries a quantity - register it`)
}

const ages = []
for (const [file, entry] of Object.entries(registry)) {
  const path = join(root, file)
  if (!existsSync(path)) continue
  if (!entry.quantity || typeof entry.quantity !== 'string') findings.push(`${file}: no quantity`)
  if (!entry.unit || typeof entry.unit !== 'string') findings.push(`${file}: no unit`)
  if (!COMPARED.has(entry.compared))
    findings.push(
      `${file}: compared must be one of ${[...COMPARED].join(', ')} - how a check uses the record is the half that tells a live baseline from a stale one`,
    )
  if (!ISO_DAY.test(entry.measured ?? ''))
    findings.push(
      `${file}: measured must be the date the number was measured, as YYYY-MM-DD - a commit sha cannot outlive a rebase`,
    )
  else if (daysSince(entry.measured) < 0)
    findings.push(`${file}: measured ${entry.measured} is in the future`)
  const recordedOnly = entry.compared === 'recorded-only'
  if (recordedOnly) {
    if (!entry.whyUncompared || typeof entry.whyUncompared !== 'string')
      findings.push(
        `${file}: compared "recorded-only" needs a whyUncompared - a record nothing compares is a finding, and it is only acceptable when the reason is written down`,
      )
  } else {
    if (!entry.command || typeof entry.command !== 'string' || entry.command.trim() === '')
      findings.push(
        `${file}: no command - a number nobody can re-run cannot be re-measured, and a baseline that cannot be re-measured is a number someone typed`,
      )
    if (!entry.measuredBy) findings.push(`${file}: no measuredBy`)
    else if (!existsSync(join(root, entry.measuredBy)))
      findings.push(`${file}: measuredBy ${entry.measuredBy} does not exist`)
  }
  let data
  try {
    data = await load(file, entry)
  } catch (error) {
    findings.push(`${file}: cannot be read as ${entry.shape} (${error.message})`)
    continue
  }
  const actual = units(data, entry)
  if (actual === null)
    findings.push(
      `${file}: shape "${entry.shape}" does not read this file - fix the registry entry`,
    )
  else if (actual !== entry.count)
    // The file holds its own count and the owning gate owns the ratchet (#7263). What is left here
    // is the distance since the entry was last looked at, which a reader should see and a gate
    // should not fail on: a lane that legitimately changes a baseline cannot be asked to hand-edit
    // this file before its own change can land.
    readings.push(
      `${file}: ${actual} ${entry.unit} now, ${entry.count} when last looked at on ${entry.measured}`,
    )
  if (entry.aggregate) {
    const total = aggregateOf(data, entry)
    if (total === null)
      findings.push(
        `${file}: aggregate path "${entry.aggregate.path}" is not a map of numbers - fix the registry entry`,
      )
    else if (entry.aggregate.recorded !== undefined)
      // The total is derived from the rows now, so a recorded copy of it is a second number nobody
      // re-measures: it can only go stale, and when it does the finding is about the copy rather
      // than about the tree. It sat 4,781,598 B over its own rows for exactly that reason (#5213).
      findings.push(
        `${file}: aggregate records a total of its own (${entry.aggregate.recorded}); the rows derive ${total} - delete \`recorded\`, the total is computed from the rows now`,
      )
  }
  ages.push({ file, age: daysSince(entry.measured ?? '') })
}

/** Entries a person says they re-measured today, named by `--restamp=<baseline file>`. */
const restamp = process.argv
  .filter((a) => a.startsWith('--restamp='))
  .flatMap((a) => a.slice('--restamp='.length).split(','))
  .map((f) => f.trim())
  .filter(Boolean)

if (process.argv.includes('--write') || restamp.length) {
  for (const file of restamp) {
    if (!(file in registry)) {
      console.log(`${file}: --restamp names no entry in scripts/baseline-quantities.json`)
      process.exit(1)
    }
  }
  // Refuse before touching anything: an unregistered file or an unmeasured entry is a structural gap
  // that a refresh would hide, not fix.
  const structural = findings.filter(
    (f) =>
      f.includes('no entry in scripts/baseline-quantities.json') ||
      f.includes('no measuredBy') ||
      f.includes('no command') ||
      f.includes('does not exist'),
  )
  if (structural.length) {
    for (const f of structural) console.log(f)
    console.log(
      `baseline quantities: refusing to write with ${structural.length} structural finding(s)`,
    )
    process.exit(1)
  }
  const changed = []
  const couldNotRunBeforeWrite = unrunnable.length
  for (const [file, entry] of Object.entries(registry)) {
    const path = join(root, file)
    if (!existsSync(path)) continue
    let data
    try {
      data = await load(file, entry)
    } catch {
      console.log(`${file}: not readable as ${entry.shape}, left alone`)
      continue
    }
    const actual = units(data, entry)
    if (actual === null) {
      console.log(`${file}: shape "${entry.shape}" does not read this file, left alone`)
      continue
    }
    if (entry.compared === 'recorded-only') continue
    if (!entry.command || typeof entry.command !== 'string' || entry.command.trim() === '') {
      unrunnable.push(
        `${file}: COULD-NOT-RUN - no command, so refreshing the number here would record a measurement nobody can re-run`,
      )
      continue
    }
    // No aggregate is written here. The total is derived from the rows on every run, and an entry
    // that records one is a finding, so a writer that refreshed `aggregate.recorded` would write a
    // number this check reports on its next pass - a re-baseline failing on its own output.
    if (actual !== entry.count) {
      changed.push(
        `${file}: ${entry.count} -> ${actual} ${entry.unit}, measured ${entry.measured ?? 'none'} -> ${today}`,
      )
      entry.count = actual
      entry.measured = today
    } else if (restamp.includes(file)) {
      changed.push(
        `${file}: count unchanged at ${actual} ${entry.unit}, measured ${entry.measured ?? 'none'} -> ${today}`,
      )
      entry.measured = today
    }
  }
  // The check pass above already named every entry it could not compare; the write pass adds its
  // own reason for the ones it refused to refresh, so only those are printed here.
  const refused = unrunnable.slice(couldNotRunBeforeWrite)
  if (refused.length) {
    for (const u of refused) console.log(u)
    console.log(
      `baseline quantities: ${refused.length} entry(ies) could not be refreshed, nothing written - a write that measured nothing is exit 2, not a finding`,
    )
    process.exit(2)
  }
  if (!changed.length) {
    console.log(
      'baseline quantities: every count already matches the tree, and no date was touched - a date moves only when its number changed or --restamp names it',
    )
    process.exit(0)
  }
  writeFileSync(REGISTRY, `${JSON.stringify(doc, null, 2)}\n`)
  for (const c of changed) console.log(`  ${c}`)
  console.log(`baseline quantities: ${changed.length} entry(s) refreshed`)
  process.exit(0)
}

const byFile = new Map(ages.map((a) => [a.file, a.age]))
if (process.argv.includes('--list')) {
  for (const [file, entry] of Object.entries(registry)) {
    const age = byFile.get(file)
    const behind = age === undefined ? 'age unknown' : `${String(age).padStart(5)} days old`
    const total = entry.aggregate ? `  [derived ${entry.aggregate.unit}]` : ''
    console.log(
      `${String(entry.count).padStart(5)} ${entry.unit.padEnd(12)} ${file}  ${behind}  ${entry.compared}${total}  <- ${entry.measuredBy ?? 'nothing measures it'}`,
    )
  }
  for (const [file, entry] of Object.entries(unstated))
    console.log(`      unstated     ${file}  ${entry.reason}`)
  for (const [file, entry] of Object.entries(notARatchet))
    console.log(`   not a ratchet   ${file}  ${entry.reason}`)
}
for (const [file, entry] of Object.entries(unstated))
  console.log(
    `unstated: ${file} - ${entry.reason}${entry.trackedIn ? ` (#${entry.trackedIn})` : ''}`,
  )
for (const [file, entry] of Object.entries(registry))
  if (entry.compared === 'recorded-only')
    console.log(`not compared: ${file} - ${entry.whyUncompared ?? 'no reason recorded'}`)
for (const f of findings) console.log(f)
for (const r of readings) console.log(`reading: ${r}`)
for (const u of unrunnable) console.log(u)
const dated = ages.filter((a) => a.age !== null).sort((a, b) => b.age - a.age)
if (dated.length)
  console.log(
    `baseline age: oldest ${dated[0].age} day(s) since measurement (${dated[0].file}), median ${dated[Math.floor(dated.length / 2)].age} of ${dated.length} known`,
  )
console.log(
  `baseline quantities: ${onDisk.length} baseline file(s) in the tree, ${Object.keys(registry).length} registered, ${Object.keys(unstated).length} unstated, ${Object.keys(notARatchet).length} not a ratchet, ${readings.length} count(s) moved since last looked at, ${findings.length} finding(s), ${unrunnable.length} could-not-run`,
)
// Findings outrank could-not-run: a finding exits 1. `unrunnable` is filled only by the --write
// path above, which exits 2 on its own refused entries before reaching this line, so it is empty
// here; the branch stays so the rule still holds if that path ever stops exiting early (#7560).
process.exit(findings.length ? 1 : unrunnable.length ? 2 : 0)
