#!/usr/bin/env node
/**
 * Did this branch move a surface without regenerating its subset?
 *
 * `gen-surface-catalogs --check` answers "is this tree consistent with itself", which is the wrong
 * question at the door of a landing: it fails on drift that another lane introduced, and it passes
 * when a branch regenerated subsets by hand into a shape the generator would not produce.
 *
 * The rule this gate enforces is narrower and belongs to the lane: a branch that changes a surface
 * must regenerate the subsets under it, in the same PR. So:
 *
 *   nothing the branch touched feeds a subset          pass, and say so
 *   it touched a surface and the check is current      pass
 *   it touched a surface and the check is stale        fail, naming the subsets and the surfaces
 *   the generator could not run                        exit 2, nothing compared
 *
 * Usage: node scripts/check-surface-subsets-against-base.mjs --base <sha>
 * Exit: 0 pass, 1 finding, 2 could not run.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.env.LH_GATE_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)))
const baseIndex = process.argv.indexOf('--base')
const base = baseIndex >= 0 ? process.argv[baseIndex + 1] : null

if (!base) {
  console.error('check-surface-subsets-against-base: no --base given, so nothing was compared')
  process.exit(2)
}

const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch {
    return null
  }
}

if (git('rev-parse', '--verify', `${base}^{commit}`) === null) {
  console.error(`check-surface-subsets-against-base: base ${base} is not a commit in this tree, so nothing was compared`)
  process.exit(2)
}

/** Files this branch changes against the base: committed and not yet committed. */
function touched() {
  const names = new Set()
  for (const args of [
    ['diff', '--name-only', base, 'HEAD'],
    ['diff', '--name-only'],
    ['ls-files', '--others', '--exclude-standard'],
  ]) {
    const out = git(...args)
    if (out === null) continue
    for (const line of out.split('\n')) if (line.trim()) names.add(line.trim())
  }
  return [...names]
}

// A surface is a file the generator reads: the manifest modules it walks. The subsets are generated
// from them, so a branch that changes neither a surface nor a subset cannot have moved the drift.
const SURFACE = /^apps\/web\/(?:app|src)\/.*\.tsx?$/
const SUBSET = /^apps\/web\/src\/ui\/lane-catalogs\/subsets\//

const changed = touched()
const surfaces = changed.filter((f) => SURFACE.test(f) && !SUBSET.test(f))
const subsets = changed.filter((f) => SUBSET.test(f))

const run = spawnSync(process.execPath, [join(root, 'scripts', 'gen-surface-catalogs.mjs'), '--check'], {
  cwd: root,
  encoding: 'utf8',
})
if (run.status === 2) {
  console.error(
    `check-surface-subsets-against-base: the generator could not run: ${(run.stderr ?? '').split('\n')[0]} - nothing was compared`,
  )
  process.exit(2)
}
const output = run.status === 0 ? '' : `${run.stdout ?? ''}${run.stderr ?? ''}`
const stale = output
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => SUBSET.test(line.replace(/ \(.*$/, '')))
  .map((line) => line.replace(/ \(.*$/, '').replace(/^surface catalogs: /, ''))

if (surfaces.length === 0) {
  console.log(
    `surface subsets: ok - this branch changes no surface, so no subset is its to regenerate (${changed.length} file(s) touched against ${base.slice(0, 9)})`,
  )
  process.exit(0)
}

if (stale.length === 0) {
  console.log(
    `surface subsets: ok - ${surfaces.length} surface file(s) touched against ${base.slice(0, 9)}, and every subset is current`,
  )
  process.exit(0)
}

console.error(
  `surface subsets: FAIL - this branch changes ${surfaces.length} surface file(s) and leaves ${stale.length} subset(s) stale. Regenerate them in this PR: node scripts/gen-surface-catalogs.mjs`,
)
for (const file of surfaces.slice(0, 8)) console.error(`  changed: ${file}`)
for (const file of stale.slice(0, 8)) console.error(`  stale:   ${file}`)
if (subsets.length === 0) {
  console.error('  no subset is in this diff, which is how the drift arrived')
}
process.exit(1)
