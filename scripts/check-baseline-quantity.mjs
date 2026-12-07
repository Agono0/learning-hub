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
 *
 * It is deliberately not a style check: it cannot judge whether a quantity is the right one. It can
 * only refuse a baseline that will not say.
 *
 *   node scripts/check-baseline-quantity.mjs           # report and exit 1 on a finding
 *   node scripts/check-baseline-quantity.mjs --list    # every entry, for a reader
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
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

const registry = JSON.parse(readFileSync(REGISTRY, 'utf8')).baselines ?? {}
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

if (process.argv.includes('--list')) {
  for (const [file, entry] of Object.entries(registry)) {
    console.log(
      `${String(entry.count).padStart(5)} ${entry.unit.padEnd(12)} ${file}  <- ${entry.measuredBy}`,
    )
  }
}
for (const f of findings) console.log(f)
console.log(
  `baseline quantities: ${onDisk.length} baseline file(s), ${Object.keys(registry).length} registered, ${findings.length} finding(s)`,
)
process.exit(findings.length ? 1 : 0)
