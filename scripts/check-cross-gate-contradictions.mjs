#!/usr/bin/env node
/**
 * Two gates that contradict each other report a failure, and the failure blames the wrong change: a
 * lane satisfies one instrument, is turned red by the other, and loses the branch because the red
 * looks like its own mistake. Every check in this repo reads the tree and none reads another check,
 * so that class has no gate of its own - it shows up as a baseline that grows instead.
 *
 * This is that gate, and it is deliberately narrow: it compares the pairs recorded by hand in
 * scripts/cross-gate-pairs.json, because a semantic cross-product of the rules is not something a
 * script can discover. What it can do is refuse to let the record drift, and refuse to report a
 * pass it did not earn.
 *
 * Three outcomes, and only the middle one is a pass:
 *
 *   a pair is live, or the record has drifted from the tree   exit 1, naming the pair and the file
 *   every pair was compared and none is live                  exit 0, with the count printed
 *   nothing could be compared                                 exit 2, and the reason
 *
 * The empty cases are exit 2 rather than 0 on purpose: no manifest, an empty pair list, a pair
 * missing a side, a file that cannot be read, a witness directory that is gone. A check that
 * compares nothing and reports nothing is indistinguishable from a check that passes, which is the
 * defect this file exists to find in other gates, so it is not allowed here.
 *
 * A pair's own state:
 *   both rule statements present, witness found      live - the collision is in the tree, and the
 *                                                    witness names the files in it
 *   both rule statements present, no witness         dormant - the rules still conflict for a new
 *                                                    input, nothing in the tree is in the collision
 *   a rule statement gone from its file              drift - the record says something the tree no
 *                                                    longer says, so the record must be corrected
 *
 * Usage: node scripts/check-cross-gate-contradictions.mjs [--root <dir>]
 * Exit: 0 pass, 1 finding, 2 could not run.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const argv = process.argv.slice(2)
const rootIndex = argv.indexOf('--root')
const root =
  rootIndex >= 0
    ? argv[rootIndex + 1]
    : process.env.LH_GATE_ROOT || dirname(dirname(fileURLToPath(import.meta.url)))

const MANIFEST = 'scripts/cross-gate-pairs.json'
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'build', 'out', '.git', 'coverage', '.turbo'])
const SOURCE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/

function couldNotRun(reason) {
  console.error(`cross-gate contradictions: ${reason}, so nothing was compared`)
  process.exit(2)
}

let manifest
try {
  manifest = JSON.parse(readFileSync(join(root, MANIFEST), 'utf8'))
} catch (error) {
  couldNotRun(`${MANIFEST} could not be read (${error.message})`)
}
const pairs = Array.isArray(manifest?.pairs) ? manifest.pairs : []
if (pairs.length === 0) couldNotRun(`${MANIFEST} records no pairs`)

const unreadable = []
function read(relative) {
  try {
    return readFileSync(join(root, relative), 'utf8')
  } catch {
    unreadable.push(relative)
    return null
  }
}

function lineOf(text, pattern) {
  const at = text.indexOf(pattern)
  return at < 0 ? null : text.slice(0, at).split('\n').length
}

function* sources(dir) {
  let entries
  try {
    entries = readdirSync(join(root, dir), { withFileTypes: true })
  } catch {
    unreadable.push(dir)
    return
  }
  for (const entry of entries) {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* sources(path)
    } else if (SOURCE.test(entry.name)) {
      yield path
    }
  }
}

/** Files under `dir` whose import lines carry `pattern` more than once, or the first file that does. */
function doubleImport(dir, pattern) {
  const hits = []
  for (const path of sources(dir)) {
    const text = read(path)
    if (text === null) continue
    const lines = text.split('\n')
    const count = lines.filter((line) => /^\s*import\b/.test(line) && line.includes(pattern)).length
    if (count > 1) hits.push(`${path}:${lines.findIndex((line) => /^\s*import\b/.test(line) && line.includes(pattern)) + 1} (imported ${count}x)`)
  }
  return hits
}

/** Files under `dir` carrying `pattern` at all. */
function occurrence(dir, pattern) {
  const hits = []
  for (const path of sources(dir)) {
    const text = read(path)
    if (text === null) continue
    const line = lineOf(text, pattern)
    if (line !== null) hits.push(`${path}:${line}`)
  }
  return hits
}

/** Entries of a TS baseline map that carry `entryPattern`, intersected with the files a JSON list names. */
function sharedBaseline(witness) {
  const text = read(witness.fileA)
  const raw = read(witness.fileB)
  if (text === null || raw === null) return null
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    couldNotRun(`${witness.fileB} is not JSON (${error.message})`)
  }
  const named = new Set()
  const collect = (value) => {
    if (Array.isArray(value)) for (const item of value) collect(item)
    else if (value && typeof value === 'object') {
      if (typeof value[witness.fileField] === 'string') named.add(value[witness.fileField])
      else for (const item of Object.values(value)) collect(item)
    }
  }
  collect(parsed)
  const normalize = (path) => (path.startsWith('apps/') ? path : `${witness.pathPrefix}${path}`)
  const entries = [...text.matchAll(/'([^']+\.(?:tsx?|jsx?|mts|cts))':\s*\{([^}]*)\}/g)]
  const inCollision = entries
    .filter(([, , body]) => body.includes(witness.entryPattern))
    .map(([, path]) => path)
    .filter((path) => named.has(normalize(path)))
  return inCollision.map((path) => `${path} (in both baselines)`)
}

const rows = []
let live = 0
let drift = 0

for (const pair of pairs) {
  const id = pair?.id
  const requires = pair?.requires
  const forbids = pair?.forbids
  const witness = pair?.witness
  if (!id || !requires?.file || !requires?.pattern || !forbids?.file || !forbids?.pattern || !witness?.kind) {
    couldNotRun(`pair ${id ?? '(no id)'} is missing a side or a witness, so it could not be compared`)
  }

  const requiresText = read(requires.file)
  const forbidsText = read(forbids.file)
  if (requiresText === null || forbidsText === null) continue

  const missing = []
  if (!requiresText.includes(requires.pattern)) missing.push(`${requires.file} no longer says ${JSON.stringify(requires.pattern)}`)
  if (!forbidsText.includes(forbids.pattern)) missing.push(`${forbids.file} no longer says ${JSON.stringify(forbids.pattern)}`)
  if (missing.length > 0) {
    drift += 1
    rows.push({ id, verdict: 'DRIFT', detail: missing.join('; '), owner: pair.owner })
    continue
  }

  const sides = `${requires.file}:${lineOf(requiresText, requires.pattern)} requires it, ${forbids.file}:${lineOf(forbidsText, forbids.pattern)} forbids it`

  let hits
  if (witness.kind === 'occurrence') hits = occurrence(witness.dir, witness.pattern)
  else if (witness.kind === 'double-import') hits = doubleImport(witness.dir, witness.pattern)
  else if (witness.kind === 'shared-baseline') hits = sharedBaseline(witness)
  else couldNotRun(`pair ${id} names an unknown witness kind ${JSON.stringify(witness.kind)}`)
  if (hits === null) continue

  if (hits.length > 0) {
    live += 1
    const shown = hits.slice(0, 5).join(', ')
    rows.push({
      id,
      verdict: 'CONTRADICTION',
      detail: `${sides}; ${hits.length} file(s) in the collision: ${shown}${hits.length > 5 ? ', ...' : ''}`,
      owner: pair.owner,
    })
  } else {
    rows.push({ id, verdict: 'dormant', detail: `${sides}; no file in the collision now`, owner: pair.owner })
  }
}

if (unreadable.length > 0) couldNotRun(`could not read ${unreadable.slice(0, 3).join(', ')}${unreadable.length > 3 ? ', ...' : ''}`)

for (const row of rows) {
  console.log(`${row.verdict.padEnd(14)} ${row.id}`)
  console.log(`               ${row.detail}`)
  if (row.owner) console.log(`               owner: ${row.owner}`)
}

const compared = rows.length
if (compared === 0) couldNotRun('every pair was skipped, so nothing was compared')
if (live > 0 || drift > 0) {
  console.error(
    `\ncross-gate contradictions: FAIL - ${compared} pair(s) compared, ${live} live, ${drift} whose record has drifted. ` +
      'A live pair costs a lane its branch: satisfying one gate fails the other. Fix the rule or record which one wins.',
  )
  process.exit(1)
}
console.log(`\ncross-gate contradictions: ${compared} pair(s) compared, none live.`)
