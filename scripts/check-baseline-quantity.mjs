#!/usr/bin/env node
/**
 * Every committed baseline file has to say what it counts and what measures it (#5213).
 *
 * A baseline is a number a gate compares against. When the number cannot be traced to a quantity and
 * a measurement, nothing can tell a live baseline from a stale one, and the gate passes for the wrong
 * reason. That is the shape of three findings in one week: #5161 (two guards that could not see a
 * merged baseline), #5736 (a route-bytes baseline 35 hours and 334,545 KB out of date), and #4932
 * (a generated file counted by nobody).
 *
 * The registry is `scripts/baseline-quantities.json`: one entry per baseline file, naming the
 * quantity, its unit, the number of units recorded, the shape of the file, and the script or test
 * that produces it. This check enforces four things, each of which can fail:
 *
 *   1. every `scripts/*baseline*.json` on disk has an entry, and every entry's file exists
 *   2. the entry names a quantity and a unit, both non-empty
 *   3. `count` equals the number of units actually in the file, so an edited baseline that did not
 *      update its registry entry fails here rather than quietly moving a gate
 *   4. `measuredBy` is a path that exists
 *   5. `measured` is the date the number was measured and `command` is the exact invocation that
 *      measured it, so a reader can re-run the command and a rebase cannot invalidate the record.
 *      A commit sha cannot do this job: it stops existing the moment a branch is rebased, which made
 *      a correct baseline unlandable (#5859) and, from the other side, let an unverifiable one
 *      through when the sha existed only in a working copy. A date and a command outlive both.
 *      The age in days is printed, because a number nobody re-measured is not wrong, it is
 *      unverified, and that is a different and faster diagnosis than "this baseline is wrong"
 *      (#5213).
 *
 * It is deliberately not a style check: it cannot judge whether a quantity is the right one. It can
 * only refuse a baseline that will not say.
 *
 *   node scripts/check-baseline-quantity.mjs           # report and exit 1 on a finding
 *   node scripts/check-baseline-quantity.mjs --list    # every entry, for a reader
 *   node scripts/check-baseline-quantity.mjs --write   # take the count from each baseline file
 *   node scripts/check-baseline-quantity.mjs --restamp=scripts/x-baseline.json
 *                                                      # I ran this entry's command today
 *
 * `--write` takes the count from each baseline file, so no human edits a number, and it moves that
 * entry's date only when the count actually changed - a number that changed was measured by
 * definition. It refuses to run when a baseline file has no entry, an entry's `measuredBy` is
 * missing, or an entry has no `command`: refreshing a number nobody can re-measure would record a
 * measurement that cannot be repeated. It prints every entry it changed, so the diff is reviewable.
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
import { fileURLToPath } from 'node:url'

// `LH_BASELINE_ROOT` lets the test run this script against a fixture tree, so the write path - the
// one that records numbers - has cases of its own instead of being exercised only on the real tree.
const root = process.env.LH_BASELINE_ROOT
  ? resolve(process.env.LH_BASELINE_ROOT)
  : dirname(dirname(fileURLToPath(import.meta.url)))
const REGISTRY = join(root, 'scripts/baseline-quantities.json')
/** Metadata keys that are not units. Anything else in a map-shaped baseline counts as one unit. */
const META = new Set([
  'note',
  'ceiling',
  'ceilingRule',
  'measured',
  'measuredAt',
  'measuredBy',
  'generatedAt',
  'schemaVersion',
  'scope',
  'command',
  '_why',
  'byShape',
  'filesWithFindings',
  'literalOnlyLanes',
  'literalOnlyLanesNote',
  'occurrences',
  'reasons',
  'unreachable',
  'multiMounted',
  'testFacing',
  'testFacingWhat',
  'acceptedFiles',
  'acceptedFilesWhat',
  'esbuild',
  'unitNote',
])

const units = (data, shape) => {
  switch (shape) {
    case 'array':
      return Array.isArray(data) ? data.length : null
    case 'entries':
    case 'routes':
    case 'accepted':
    case 'modules':
    case 'components':
    case 'files':
    case 'keys':
    case 'missing':
    case 'mutating':
      if (Array.isArray(data)) return data.length
      if (!data || typeof data[shape] !== 'object' || data[shape] === null) return null
      return Array.isArray(data[shape])
        ? data[shape].length
        : Object.keys(data[shape]).filter((k) => !META.has(k)).length
    case 'map':
      return data && typeof data === 'object' && !Array.isArray(data)
        ? Object.keys(data).filter((k) => !META.has(k)).length
        : null
    default:
      return null
  }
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
const onDisk = readdirSync(join(root, 'scripts'))
  .filter(
    (name) =>
      name.endsWith('.json') && /baseline/i.test(name) && name !== 'baseline-quantities.json',
  )
  .map((name) => `scripts/${name}`)

const findings = []
/** Rules that could not look: named, counted, and never a pass. */
const unrunnable = []
for (const file of onDisk) {
  if (!registry[file])
    findings.push(
      `${file}: no entry in scripts/baseline-quantities.json - a baseline that does not say what it counts cannot be told from a stale one`,
    )
}
for (const [file, entry] of Object.entries(registry)) {
  const path = join(root, file)
  if (!existsSync(path)) {
    findings.push(`${file}: registered but not in the tree - remove the entry or restore the file`)
    continue
  }
  if (!entry.quantity || typeof entry.quantity !== 'string') findings.push(`${file}: no quantity`)
  if (!entry.unit || typeof entry.unit !== 'string') findings.push(`${file}: no unit`)
  if (!ISO_DAY.test(entry.measured ?? ''))
    findings.push(
      `${file}: measured must be the date the number was measured, as YYYY-MM-DD - a commit sha cannot outlive a rebase`,
    )
  else if (daysSince(entry.measured) < 0)
    findings.push(`${file}: measured ${entry.measured} is in the future`)
  if (!entry.command || typeof entry.command !== 'string' || entry.command.trim() === '')
    findings.push(
      `${file}: no command - a number nobody can re-run cannot be re-measured, and a baseline that cannot be re-measured is a number someone typed`,
    )
  if (!entry.measuredBy) findings.push(`${file}: no measuredBy`)
  else if (!existsSync(join(root, entry.measuredBy)))
    findings.push(`${file}: measuredBy ${entry.measuredBy} does not exist`)
  let data
  try {
    data = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    findings.push(`${file}: not JSON (${error.message})`)
    continue
  }
  const actual = units(data, entry.shape)
  if (actual === null)
    findings.push(
      `${file}: shape "${entry.shape}" does not read this file - fix the registry entry`,
    )
  else if (actual !== entry.count)
    findings.push(`${file}: registry says ${entry.count} ${entry.unit}, the file holds ${actual}`)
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
      data = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      console.log(`${file}: not JSON, left alone`)
      continue
    }
    const actual = units(data, entry.shape)
    if (actual === null) {
      console.log(`${file}: shape "${entry.shape}" does not read this file, left alone`)
      continue
    }
    if (!entry.command || typeof entry.command !== 'string' || entry.command.trim() === '') {
      unrunnable.push(
        `${file}: COULD-NOT-RUN - no command, so refreshing the number here would record a measurement nobody can re-run`,
      )
      continue
    }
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
    console.log(`baseline quantities: ${refused.length} entry(ies) could not be refreshed, nothing written`)
    process.exit(1)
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

const ages = Object.entries(registry)
  .map(([file, entry]) => ({ file, age: daysSince(entry.measured ?? '') }))
  .filter((a) => a.age !== null)
  .sort((a, b) => b.age - a.age)
if (process.argv.includes('--list')) {
  const byFile = new Map(ages.map((a) => [a.file, a.age]))
  for (const [file, entry] of Object.entries(registry)) {
    const age = byFile.get(file)
    const behind = age === undefined ? 'age unknown' : `${String(age).padStart(5)} days old`
    console.log(
      `${String(entry.count).padStart(5)} ${entry.unit.padEnd(12)} ${file}  ${behind}  <- ${entry.measuredBy}`,
    )
  }
}
for (const f of findings) console.log(f)
for (const u of unrunnable) console.log(u)
if (ages.length) {
  const oldest = ages[0]
  console.log(
    `baseline age: oldest ${oldest.age} day(s) since measurement (${oldest.file}), median ${ages[Math.floor(ages.length / 2)].age} of ${ages.length} known`,
  )
}
console.log(
  `baseline quantities: ${onDisk.length} baseline file(s), ${Object.keys(registry).length} registered, ${findings.length} finding(s), ${unrunnable.length} could-not-run`,
)
process.exit(findings.length || unrunnable.length ? 1 : 0)
