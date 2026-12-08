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
 *   it edited a subset and the check is current        pass
 *   it touched a surface and the check is stale        fail, naming the subsets and the surfaces
 *   it edited a subset and the check is stale          fail, naming the subset it edited
 *   the generator could not run                        exit 2, nothing compared
 *
 * A changed subset is a trigger in its own right. A subset may be written by hand (the rule is in
 * gen-surface-catalogs.mjs's header), and a hand-write that drops a key the surface still calls
 * leaves a raw key on screen without moving a manifest. The first version of this gate ran the
 * check only when a `*-lanes.ts` moved, so the branch that followed the hand-writing rule was the
 * one branch it never looked at.
 *
 * This is the fast, branch-scoped half of the question. `check:surface-catalogs` in
 * scripts/run-checks.mjs runs the same `--check` over the whole tree on every branch, so the two
 * differ in reach rather than in judgement: when they disagree, the runner is authoritative and
 * this gate is the one to fix.
 *
 * Usage: node scripts/check-surface-subsets-against-base.mjs [--base <sha>]
 *        Without --base it uses the merge base with origin/main, then main.
 * Exit: 0 pass, 1 finding, 2 could not run.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.env.LH_GATE_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)))

const git = (...args) => {
  try {
    return execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  } catch {
    return null
  }
}

/**
 * The base is the merge base with `origin/main`, not `origin/main` itself: a branch is judged against
 * where it left main, so a surface another landing moved on main since does not make every open
 * branch stale. `--base` still wins when it is given, which is what a caller that already knows the
 * base passes. No base at all is exit 2, not a pass: a run with nothing to compare against has
 * checked nothing, and saying so is the whole difference between this gate and a comment.
 */
const baseIndex = process.argv.indexOf('--base')
let base = baseIndex >= 0 ? process.argv[baseIndex + 1] : null
if (!base) {
  for (const candidate of ['origin/main', 'main']) {
    const merge = git('merge-base', 'HEAD', candidate)
    if (merge) {
      base = merge
      break
    }
  }
  if (!base) {
    console.error(
      'check-surface-subsets-against-base: no --base given, and this clone has no merge base with origin/main or main, so nothing was compared. ' +
        'Fetch it (a shallow clone has no merge base: git fetch --unshallow) or pass --base <sha>.',
    )
    process.exit(2)
  }
}

if (git('rev-parse', '--verify', `${base}^{commit}`) === null) {
  console.error(
    `check-surface-subsets-against-base: base ${base} is not a commit in this tree, so nothing was compared`,
  )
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

// A surface is a file the generator reads, which is narrower than "a file under apps/web": it walks
// apps/web/{app,src} and reads only the manifest modules, `-lanes.ts`. Matching every source file
// here would tell a branch that touched an unrelated component to regenerate subsets it did not
// move, which is the false positive the merge-base rule exists to prevent - a gate worse than none.
// The pattern is the generator's own (`MANIFEST` in gen-surface-catalogs.mjs); the test compares the
// two sources so they cannot drift apart.
const SURFACE = /^apps\/web\/(?:app|src)\/.*-lanes\.ts$/
const SUBSET = /^apps\/web\/src\/ui\/lane-catalogs\/subsets\//

const changed = touched()
const surfaces = changed.filter((f) => SURFACE.test(f) && !SUBSET.test(f))
const subsets = changed.filter((f) => SUBSET.test(f))

const generatorPath = join(root, 'scripts', 'gen-surface-catalogs.mjs')
if (!existsSync(generatorPath)) {
  console.error(
    'check-surface-subsets-against-base: scripts/gen-surface-catalogs.mjs is not in this tree, so nothing was compared',
  )
  process.exit(2)
}
const run = spawnSync(process.execPath, [generatorPath, '--check'], {
  cwd: root,
  encoding: 'utf8',
})
// A generator that is not there at all is the plainest form of "nothing was compared": spawnSync
// reports it as an error with no status, and reading that as a pass is how a deleted file turns a
// gate green.
if (run.error) {
  console.error(
    `check-surface-subsets-against-base: the generator scripts/gen-surface-catalogs.mjs could not be run (${run.error.code ?? run.error.message}) - nothing was compared`,
  )
  process.exit(2)
}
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

// No changed surface and no changed subset is the only pass this early return may take. A hand-write
// that drops a key moves no manifest, and exiting 0 on it would wave through the exact branch the
// hand-writing rule recommends.
if (surfaces.length === 0 && subsets.length === 0) {
  console.log(
    `surface subsets: ok - this branch changes no surface and edits no subset, so no subset is its to regenerate (${changed.length} file(s) touched against ${base.slice(0, 9)})`,
  )
  process.exit(0)
}

// A generator that died is not a generator that found nothing. Exit 1 with no stale subset named is
// a crash - a missing module, a syntax error - and reading it as "every subset is current" is how a
// gate reports a pass it did not earn. The surface branch below is the one that reaches this.
if (run.status !== 0 && stale.length === 0) {
  const first = (output.trim().split('\n')[0] || 'no output').slice(0, 160)
  console.error(
    `check-surface-subsets-against-base: the generator exited ${run.status ?? 'without a status'} without naming a stale subset: ${first} - nothing was compared`,
  )
  process.exit(2)
}

if (stale.length === 0) {
  console.log(
    `surface subsets: ok - ${surfaces.length} surface file(s) touched against ${base.slice(0, 9)}, and every subset is current`,
  )
  process.exit(0)
}

const moved =
  surfaces.length > 0
    ? `changes ${surfaces.length} surface file(s)`
    : `edits ${subsets.length} subset(s)`
console.error(
  `surface subsets: FAIL - this branch ${moved} and leaves ${stale.length} subset(s) stale. Regenerate them in this PR: node scripts/gen-surface-catalogs.mjs`,
)
for (const file of surfaces.slice(0, 8)) console.error(`  changed: ${file}`)
for (const file of subsets.slice(0, 8)) console.error(`  edited:  ${file}`)
for (const file of stale.slice(0, 8)) console.error(`  stale:   ${file}`)
if (subsets.length === 0) {
  console.error('  no subset is in this diff, which is how the drift arrived')
}
process.exit(1)
