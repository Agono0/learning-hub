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
 *   5. `recordedAt` is the commit that last changed the baseline file, so the distance from HEAD is
 *      the age of the number. A baseline recorded 2,000 commits ago is not wrong, it is unverified,
 *      and that is a different and much faster diagnosis than "this baseline is wrong" (#5213).
 *      When the clone is shallow and the commit is not present, the age is printed as unknown and
 *      this rule does not fire: a shallow clone cannot tell staleness from absent history.
 *
 * It is deliberately not a style check: it cannot judge whether a quantity is the right one. It can
 * only refuse a baseline that will not say.
 *
 *   node scripts/check-baseline-quantity.mjs           # report and exit 1 on a finding
 *   node scripts/check-baseline-quantity.mjs --list    # every entry, for a reader
 *   node scripts/check-baseline-quantity.mjs --write   # refresh count and recordedAt from the tree
 *
 * `--write` is the mechanical refresh: it takes the count from each baseline file and the sha from the
 * commit that last changed it, so no human edits a number. It refuses to run when a baseline file has
 * no entry or an entry's `measuredBy` is missing, so it can never be used to paper over a baseline
 * nobody measures, and it prints every entry it changed so the diff is reviewable.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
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

/** The commit that last changed a file, or null when this clone cannot see it. */
const lastCommit = (file) => {
  const r = spawnSync('git', ['log', '-1', '--format=%H', '--', file], {
    cwd: root,
    encoding: 'utf8',
  })
  return r.status === 0 ? r.stdout.trim() || null : null
}
/** How many commits HEAD is ahead of a commit, or null when it is not in this clone. */
const distance = (sha) => {
  const r = spawnSync('git', ['rev-list', '--count', `${sha}..HEAD`], {
    cwd: root,
    encoding: 'utf8',
  })
  return r.status === 0 ? Number(r.stdout.trim()) : null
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
  if (!/^[0-9a-f]{40}$/.test(entry.recordedAt ?? ''))
    findings.push(
      `${file}: recordedAt must be the full 40-character commit the count was recorded at`,
    )
  else {
    const last = lastCommit(file)
    if (last && last !== entry.recordedAt)
      findings.push(
        `${file}: recordedAt says ${entry.recordedAt.slice(0, 9)}, the file was last changed at ${last.slice(0, 9)} - record the sha you measured at`,
      )
  }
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

if (process.argv.includes('--write')) {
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
    const last = lastCommit(file)
    if (actual === null) {
      console.log(`${file}: shape "${entry.shape}" does not read this file, left alone`)
      continue
    }
    if (!last) {
      console.log(`${file}: this clone cannot see the commit that last changed it, left alone`)
      continue
    }
    if (actual !== entry.count || last !== entry.recordedAt) {
      changed.push(
        `${file}: ${entry.count} -> ${actual} ${entry.unit}, recordedAt ${(entry.recordedAt ?? 'none').slice(0, 9)} -> ${last.slice(0, 9)}`,
      )
      entry.count = actual
      entry.recordedAt = last
    }
  }
  if (!changed.length) {
    console.log('baseline quantities: every entry already matches the tree')
    process.exit(0)
  }
  writeFileSync(REGISTRY, `${JSON.stringify(doc, null, 2)}\n`)
  for (const c of changed) console.log(`  ${c}`)
  console.log(`baseline quantities: ${changed.length} entry(s) refreshed`)
  process.exit(0)
}

const ages = Object.entries(registry)
  .map(([file, entry]) => ({ file, age: distance(entry.recordedAt ?? '') }))
  .filter((a) => a.age !== null)
  .sort((a, b) => b.age - a.age)
if (process.argv.includes('--list')) {
  const byFile = new Map(ages.map((a) => [a.file, a.age]))
  for (const [file, entry] of Object.entries(registry)) {
    const age = byFile.get(file)
    const behind = age === undefined ? 'age unknown' : `${String(age).padStart(5)} commits behind`
    console.log(
      `${String(entry.count).padStart(5)} ${entry.unit.padEnd(12)} ${file}  ${behind}  <- ${entry.measuredBy}`,
    )
  }
}
for (const f of findings) console.log(f)
if (ages.length) {
  const oldest = ages[0]
  console.log(
    `baseline age: oldest ${oldest.age} commits behind HEAD (${oldest.file}), median ${ages[Math.floor(ages.length / 2)].age} of ${ages.length} known`,
  )
}
console.log(
  `baseline quantities: ${onDisk.length} baseline file(s), ${Object.keys(registry).length} registered, ${findings.length} finding(s)`,
)
process.exit(findings.length ? 1 : 0)
