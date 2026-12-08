#!/usr/bin/env node
/**
 * Two gates that contradict each other report a failure, and the failure blames the wrong change: a
 * lane satisfies one instrument, is turned red by the other, and loses the branch because the red
 * looks like its own mistake. Every check in this repo reads the tree and none reads another check,
 * so that class has no gate of its own - it shows up as a baseline that grows instead.
 *
 * This is that gate. It is deliberately narrow: it compares the pairs recorded by hand in
 * scripts/cross-gate-pairs.json, because a semantic cross-product of the rules is not something a
 * script can discover.
 *
 * It is a RATCHET, not a red gate. A pair whose collision already exists in the tree is seeded in
 * scripts/cross-gate-baseline.json with the issue that owns it, and the seed can only fall:
 *
 *   a collision the seed does not list                  fail - a new file in a collision
 *   a seeded entry that no longer reproduces            fail - lower the seed with the fix
 *   every collision seeded, and nothing new             pass, with the count and the issue
 *   a pair with no seed whose collision is in the tree  fail - nothing owns it yet
 *   nothing could be compared                           exit 2, and the reason
 *
 * The second rule is what keeps this honest. A baseline that is only checked for growth keeps
 * describing a tree that has moved on, and the number stops meaning anything; requiring the entry to
 * still reproduce means a fix that lands without lowering the seed fails here rather than passing
 * quietly.
 *
 * Exit 0 pass, 1 finding, 2 could not run.
 *
 * Usage: node scripts/check-cross-gate-contradictions.mjs [--root <dir>]
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const argv = process.argv.slice(2)
const rootIndex = argv.indexOf('--root')
const root =
  rootIndex >= 0
    ? argv[rootIndex + 1]
    : process.env.LH_GATE_ROOT || dirname(dirname(fileURLToPath(import.meta.url)))

const MANIFEST = 'scripts/cross-gate-pairs.json'
const BASELINE = 'scripts/cross-gate-baseline.json'
const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  'dist',
  'build',
  'out',
  '.git',
  'coverage',
  '.turbo',
])
const SOURCE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/

function couldNotRun(reason) {
  console.error(`cross-gate contradictions: ${reason}, so nothing was compared`)
  process.exit(2)
}

function readJson(relative) {
  try {
    return JSON.parse(readFileSync(join(root, relative), 'utf8'))
  } catch (error) {
    couldNotRun(`${relative} could not be read (${error.message})`)
  }
}

const manifest = readJson(MANIFEST)
const pairs = Array.isArray(manifest?.pairs) ? manifest.pairs : []
if (pairs.length === 0) couldNotRun(`${MANIFEST} records no pairs`)

const baseline = readJson(BASELINE)
const seeds = new Map()
for (const seed of Array.isArray(baseline?.seeds) ? baseline.seeds : []) {
  if (!seed?.pair || !Array.isArray(seed.files))
    couldNotRun(`${BASELINE} has a seed with no pair or no file list`)
  seeds.set(seed.pair, seed)
}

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

/** Files under `dir` whose import lines carry `pattern` more than once. */
function doubleImport(dir, pattern) {
  const hits = []
  for (const path of sources(dir)) {
    const text = read(path)
    if (text === null) continue
    const lines = text.split('\n')
    const imports = lines.filter((line) => /^\s*import\b/.test(line) && line.includes(pattern))
    if (imports.length > 1) hits.push({ path, note: `imported ${imports.length}x` })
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
    if (line !== null) hits.push({ path, note: `line ${line}` })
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
  return entries
    .filter(([, , body]) => body.includes(witness.entryPattern))
    .map(([, path]) => path)
    .filter((path) => named.has(normalize(path)))
    .map((path) => ({ path, note: 'in both baselines' }))
}

const rows = []
let grew = 0
let stale = 0
let unseeded = 0

for (const pair of pairs) {
  const id = pair?.id
  const requires = pair?.requires
  const forbids = pair?.forbids
  const witness = pair?.witness
  if (
    !id ||
    !requires?.file ||
    !requires?.pattern ||
    !forbids?.file ||
    !forbids?.pattern ||
    !witness?.kind
  ) {
    couldNotRun(
      `pair ${id ?? '(no id)'} is missing a side or a witness, so it could not be compared`,
    )
  }

  const requiresText = read(requires.file)
  const forbidsText = read(forbids.file)
  if (requiresText === null || forbidsText === null) continue

  const missing = []
  if (!requiresText.includes(requires.pattern))
    missing.push(`${requires.file} no longer says ${JSON.stringify(requires.pattern)}`)
  if (!forbidsText.includes(forbids.pattern))
    missing.push(`${forbids.file} no longer says ${JSON.stringify(forbids.pattern)}`)
  if (missing.length > 0) {
    grew += 1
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

  const seed = seeds.get(id)
  const seeded = new Set(seed?.files ?? [])
  const found = new Set(hits.map((hit) => hit.path))
  const added = [...found].filter((path) => !seeded.has(path))
  const gone = [...seeded].filter((path) => !found.has(path))

  if (seed) {
    if (added.length > 0 || gone.length > 0) {
      if (added.length > 0) grew += 1
      if (gone.length > 0) stale += 1
      const parts = [sides]
      if (added.length > 0)
        parts.push(
          `${added.length} new: ${added.slice(0, 5).join(', ')}${added.length > 5 ? ', ...' : ''}`,
        )
      if (gone.length > 0)
        parts.push(
          `${gone.length} seeded and no longer reproducing, lower the seed: ${gone.slice(0, 5).join(', ')}${gone.length > 5 ? ', ...' : ''}`,
        )
      rows.push({
        id,
        verdict: added.length > 0 ? 'GREW' : 'STALE-SEED',
        detail: parts.join('; '),
        owner: seed.issue,
      })
      continue
    }
    rows.push({
      id,
      verdict: 'seeded',
      detail: `${sides}; ${found.size} file(s) seeded, nothing new (${seed.issue})`,
      owner: pair.owner,
    })
    continue
  }

  if (found.size > 0) {
    unseeded += 1
    rows.push({
      id,
      verdict: 'CONTRADICTION',
      detail: `${sides}; ${found.size} file(s) in the collision and no seed: ${[...found].slice(0, 5).join(', ')}`,
      owner: pair.owner,
    })
    continue
  }

  rows.push({
    id,
    verdict: 'dormant',
    detail: `${sides}; no file in the collision now`,
    owner: pair.owner,
  })
}

if (unreadable.length > 0)
  couldNotRun(
    `could not read ${unreadable.slice(0, 3).join(', ')}${unreadable.length > 3 ? ', ...' : ''}`,
  )
if (rows.length === 0) couldNotRun('every pair was skipped, so nothing was compared')

for (const row of rows) {
  console.log(`${row.verdict.padEnd(14)} ${row.id}`)
  console.log(`               ${row.detail}`)
  if (row.owner) console.log(`               owner: ${row.owner}`)
}

if (grew > 0 || stale > 0 || unseeded > 0) {
  console.error(
    `\ncross-gate contradictions: FAIL - ${rows.length} pair(s) compared, ${grew} grown or drifted, ${stale} with a seed that no longer reproduces, ${unseeded} with an unowned collision. ` +
      'A collision costs a lane its branch: satisfying one gate fails the other. Seed it with the issue that owns it, or fix the rule.',
  )
  process.exit(1)
}
const seededTotal = [...seeds.values()].reduce((sum, seed) => sum + seed.files.length, 0)
console.log(
  `\ncross-gate contradictions: ${rows.length} pair(s) compared, ${seededTotal} seeded file(s), none new.`,
)
