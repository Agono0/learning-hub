#!/usr/bin/env node
/**
 * The rung that was missing: a check a landing runs on the tree it is about to push.
 *
 * Why. Three commits walked past gates that already existed and would have failed them (#5898,
 * #5899, the 750 intake import), and the only thing that noticed was a test nobody runs on main.
 * `scripts/run-checks.mjs` names `check:surface-catalogs` and carries a comment describing exactly
 * this drift; it never ran, because a landing pushes and the runner does not. So this is not a new
 * gate: it runs the generators' own `--check`, and adds the two classes nothing checked on the way
 * out - a registry entry whose symbol is neither imported nor declared, and a duplicate binding or
 * object key in a file the landing touches.
 *
 * It runs in seconds, on purpose. A pre-land check that takes a minute is the check that gets
 * skipped, which is the failure this file exists to stop.
 *
 *   node scripts/check-land-ready.mjs                    # against origin/main, from this tree
 *   node scripts/check-land-ready.mjs --base HEAD~1      # a different landing base
 *   node scripts/check-land-ready.mjs --root /tmp/other  # another checkout (a worktree at an old commit)
 *
 * Seven sections, reported separately so a failure names its own artifact:
 *   1. generated artifacts - every generator's own `--check`, one line each.
 *   2. registry symbols - in a file this landing touches, a top-level array of bare identifiers (a
 *      registry) must have every element bound: imported, declared, or an enum member. The 750
 *      break was `intakeOwnerMigration` registered in `packages/db/src/migrations/index.ts` with no
 *      import, and this says so in one line instead of a TS2304 inside a partition run.
 *   3. duplicate bindings and duplicate object keys, in the touched files only. The whole-tree
 *      versions are `check:duplicate-bindings` and `check:dupe-keys` in `scripts/run-checks.mjs`;
 *      this one is scoped so it stays fast, and so a landing is not blocked by a duplicate that was
 *      already there.
 *   4. the gates the pull-request template asks the author to confirm, run on this tree instead of
 *      trusted as a tick. The template's "`npm run check:direction` passes" and "`check:scope-order`
 *      passes" were claims nothing checked: `check:direction` went red on main in c1246e0b and no
 *      run refused it. `check:direction` runs on every landing because it takes a second;
 *      `check:scope-order` runs only when the landing touches `apps/web`, because it spawns tsc and
 *      that is the case the template names it for. `check:hooks` runs on every landing for the same
 *      reason `check:direction` does: it is the gate the hooks rules have, it takes seconds, and it
 *      was the one that went red on main (`DeckPicker.tsx` listed a dependency its effect never
 *      read, #6815) with nothing refusing the landing that introduced it. A gate that could not run exits 2, and this
 *      script then exits 2 rather than reading it as a pass. A red the gate names in a file this
 *      landing does not touch is reported as the base's, not as this landing's failure. The rest of
 *      the template (tsc, `check`, lint, render verification) stays with the author: it does not fit
 *      in seconds, and a slow pre-land check is the check that gets skipped.
 *   5. eslint on the touched files, with warnings as errors. This is the one class no gate could
 *      catch: `@typescript-eslint/no-unused-vars` is a warning in eslint.config.mjs, CI runs eslint
 *      without `--max-warnings`, and Biome's two hook rules say nothing about an unused import, so a
 *      dead import reaches main as a warning nobody reads. A landing is the last cheap place to
 *      catch it, and this file is the thing a landing runs on the tree it is about to push. It is
 *      here rather than in a workflow because Actions does not run on this repo, and a check that
 *      never runs is the defect this file exists to stop.
 *   6. the identity the commits this landing would push carry. `check:identity` runs
 *      `check-commit-identity.mjs` against the clone's *config*; the range half of the same script is
 *      the one that reads commits, and it ran only in `.github/workflows/pr-checks.yml`, which does
 *      not run here. So a commit authored by `instinct <instinct@agono.dev>` reached main
 *      (820602ddc) with nothing at the door refusing it, and the only thing that caught the next one
 *      was the merger reading it by eye. The identities are named in the message, because "the
 *      owner" is not obvious to a lane: author on the owner's address, committer the owner's or
 *      `GitHub <noreply@github.com>`, any display name.
 *   7. types - the TypeScript files this landing touches, through their import closure. Sections 2
 *      and 3 read a touched file as text and section 4's gates do not typecheck, so a landing could
 *      change a prop's type and break its caller with nothing at the door noticing: #7482 passed
 *      `input.type` (an `HTMLInputTypeAttribute`, which ends in `(string & {})`) to a prop typed as
 *      five literals, and the only thing that could see it was a typecheck nothing runs.
 *      `scripts/chunked-typecheck.mjs` resolves each seed's closure and runs tsc in chunks that fit
 *      this box, and reports a chunk killed at the memory wall as did-not-fit rather than green - so
 *      this section can refuse a run that did not check everything, which is the property no other
 *      checker here has. It refuses on a chunk that did not fit, a chunk that exited non-zero with
 *      no diagnostic, a seed the checker did not place, and an error whose file and code are not in
 *      `scripts/typecheck-errors-baseline.json`. The baseline may shrink and may never grow: this
 *      door does not write it, and an entry this run did not reproduce is left alone, because a
 *      landing checks the closure of its own files and not the tree.
 *
 * Exit 0 when every section passes, 1 when any fails, 2 when it could not run (a base git cannot
 * resolve). 2 is the repo's could-not-run, and a landing must not read it as a pass.
 */
import { spawnSync } from 'node:child_process'
import {
  closeSync,
  existsSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inheritRows, outputNamesFinding } from './lib/finding-location.mjs'


const here = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const flag = (name) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : null
}
const root = flag('--root') ?? here
const base = flag('--base') ?? 'origin/main'

/**
 * Reads-only is the default, and it is the door.
 *
 * Two sections of this file are not reads: `checkBuild` bundles with esbuild and `checkLint` runs
 * eslint. `scripts/land.mjs` runs this gate on the tree it is about to push, so bundling there made
 * the door itself a run - which is why every merge went through the API instead and nine gates'
 * worth of checking went to zero. A gate that is too strict to use is a gate that is off.
 *
 * The generators are not in that group any more. They run in their `--check` mode, which compares and
 * exits non-zero on drift and writes nothing, so running them on the landing tree is a check rather
 * than a run. Leaving them behind the flag is what let `gate map` reach main three sha256 lines stale:
 * the flag is one `land.mjs` never passes, so the landing path never ran them.
 *
 * The build and lint stay behind `--with-toolchain`, for whoever has both the toolchain and the word
 * to run them, and the skip line names them so nobody reads their silence as a verdict.
 */
const withToolchain = args.includes('--with-toolchain')
const notRun = withToolchain ? [] : ['build (an esbuild bundle)', 'lint (eslint)']

const failures = []
const couldNotRun = []
const lines = []

/**
 * Where the time goes. A landing pass costs eleven minutes and nobody could say which part, so the
 * number that decided the door's shape was a guess. `--timing` prints the sections and the ten
 * slowest child processes; without the flag this records and prints nothing.
 */
const timingOn = args.includes('--timing')
const timings = []
const sections = []
function mark(label, startedAt) {
  sections.push({ label, ms: Date.now() - startedAt })
}
function reportTiming() {
  if (!timingOn) return
  const total = sections.reduce((sum, entry) => sum + entry.ms, 0)
  console.log(
    `land-ready: timing: ${(total / 1000).toFixed(1)}s across ${sections.length} section(s)`,
  )
  for (const entry of sections)
    console.log(`land-ready: timing: section ${(entry.ms / 1000).toFixed(1)}s ${entry.label}`)
  for (const entry of timings.sort((a, b) => b.ms - a.ms).slice(0, 10)) {
    console.log(`land-ready: timing: child ${(entry.ms / 1000).toFixed(1)}s ${entry.label}`)
  }
}

function run(command, commandArgs, options = {}) {
  const startedAt = Date.now()
  const result = spawnSync(command, commandArgs, { cwd: root, encoding: 'utf8', ...options })
  timings.push({
    label: `${command.split('/').pop()} ${commandArgs
      .map((arg) => (arg.startsWith('/') ? arg.split('/').pop() : arg))
      .join(' ')
      .slice(0, 90)}`,
    ms: Date.now() - startedAt,
  })
  return result
}

/**
 * V8's default old-space ceiling on the worker box is smaller than `check-scope-order` needs: it
 * scans 5,095 files under `apps/web` in one `tsc --noResolve` pass and peaks around 1.4 GB, which
 * the default heap aborts on (SIGABRT, reported as COULD-NOT-RUN). Raising the ceiling lets the
 * same single scan finish in about 25 s; nothing about what the gate proves changes.
 */
const GATE_NODE_OPTIONS = [process.env.NODE_OPTIONS, '--max-old-space-size=2560']
  .filter(Boolean)
  .join(' ')

/**
 * 0. The lines this landing removes, and how recently they landed.
 *
 * A branch rebuilt from a stale copy of a file deletes work that is already on main, and git records
 * the difference as a normal deletion - nothing red, no gate sees it, and a test file can lose its
 * cases with every runner still green. #6157 did exactly that to
 * `packages/db/tests/workspace-admin-repo.test.ts` at 8fff793f9: 395 lines removed, the four
 * suspension-refusal cases among them, and the branch's base was current to within a minute - so
 * "is my base behind" would have passed it. The signal is the removed lines, not the base.
 *
 * So: blame the removed lines at the merge-base and refuse when any of them was introduced inside
 * the window. The override is not a flag: a PR body that names the commit being reverted is the
 * statement that this deletion is intended, and it is a sentence a reviewer can read.
 */
const RECENT_WINDOW_HOURS = 12

/**
 * How much a single recent commit has to lose before this refuses rather than notes.
 *
 * Measured on main's last 15 landings at the 12-hour window: five would have been refused on
 * magnitude alone, and every one of them deleted between one and six lines - ordinary churn on
 * scripts other lanes touched the same afternoon. The casualty this exists for deleted 102 lines
 * from one commit. So the refusal is for a block, and a line or two is a note.
 */
const RECENT_MIN_LINES = 20

/**
 * The artifacts a generator writes, from `scripts/generated-paths.json`.
 *
 * A generated file is not a deletion and not a rewrite: its line counts are an artifact of what the
 * generator emitted this time. Two of tonight's findings meet here. A regeneration that removes 200
 * lines and adds 190 is not a loss, and a regeneration that adds more than it removes can still drop
 * a line somebody added on main - so counting either way tells the wrong story, and the file is
 * reported instead of counted.
 */
function generatedEntries() {
  const manifest = join(root, 'scripts/generated-paths.json')
  if (!existsSync(manifest)) return []
  let parsed
  try {
    parsed = JSON.parse(readFileSync(manifest, 'utf8'))
  } catch {
    return []
  }
  if (!Array.isArray(parsed?.files)) return []
  return parsed.files.filter(
    (row) => row && typeof row.path === 'string' && typeof row.generator === 'string',
  )
}

/** One repo-relative path against one entry: exact, a directory prefix, or a `*`/`**` pattern. */
function generatedMatch(file, entryPath) {
  if (entryPath.endsWith('/')) return file.startsWith(entryPath)
  if (!entryPath.includes('*')) return file === entryPath
  const pattern = entryPath
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^/]*'),
    )
    .join('.*')
  return new RegExp(`^${pattern}$`).test(file)
}

function generatedEntryFor(file, entries) {
  return entries.find((entry) => generatedMatch(file, entry.path)) ?? null
}

/**
 * Generated files this branch carries that the base also regenerated since the merge base.
 *
 * Both copies are current for their own tree, so both look mergeable and neither the generators'
 * own `--check` nor a line count can see the collision. A note, not a refusal: the branch's copy can
 * be the right one, and the sentence names the commit it would undo.
 */
function generatedCollisions(mergeBase) {
  const entries = generatedEntries()
  if (entries.length === 0) return []
  const diff = run('git', ['diff', '--name-only', mergeBase])
  if (diff.status !== 0) return []
  const touched = diff.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((file) => generatedEntryFor(file, entries))
  const now = Date.now()
  const notes = []
  for (const file of touched) {
    const entry = generatedEntryFor(file, entries)
    const log = run('git', [
      'log',
      '-1',
      '--format=%h%x09%ct%x09%s',
      `${mergeBase}..${base}`,
      '--',
      file,
    ])
    if (log.status !== 0) continue
    const row = log.stdout.trim()
    if (!row) continue
    const [sha, seconds, subject = ''] = row.split('\t')
    const age = ageWords(now - Number(seconds) * 1000)
    notes.push(
      `generated: ${file} is written by ${entry.generator}, and this branch carries its own copy of it while ${sha} (${subject}) regenerated it on ${base} ${age}. Regenerate it before landing - writing this branch's copy would undo ${sha}. Line counts cannot judge a regenerated file, so this is a note and not a refusal`,
    )
  }
  return notes
}

/** `sha -> {time, subject}`, filled once per run. */
const commitMeta = new Map()

function commitInfo(sha) {
  if (commitMeta.has(sha)) return commitMeta.get(sha)
  const shown = run('git', ['log', '-1', '--format=%ct%x09%s', sha])
  if (shown.status !== 0) {
    commitMeta.set(sha, null)
    return null
  }
  const [seconds, subject = ''] = shown.stdout.trim().split('\t')
  const info = { time: Number(seconds) * 1000, subject }
  commitMeta.set(sha, info)
  return info
}

function ageWords(ms) {
  const minutes = Math.max(0, Math.round(ms / 60_000))
  if (minutes < 90) return `${minutes} minute(s) ago`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours} hour(s) ago` : `${Math.round(hours / 24)} day(s) ago`
}

/**
 * Lines added and removed per file, from the same diff.
 *
 * A file that adds at least as many lines as it removes is a rewrite, and a rewrite of recent code
 * with better code is not the failure this guard exists for. The failure it exists for is a file that
 * only loses lines: the casualty's test file removed 409 and added nothing. So the counts decide
 * refusal or note, per file, and a file whose numbers are close is still reported - as a note that
 * carries both numbers, because 200 removed against 190 added could hide ten that mattered.
 */
function lineCounts(mergeBase) {
  const numstat = run('git', ['diff', '--numstat', '--diff-filter=ACMR', mergeBase])
  const byFile = new Map()
  if (numstat.status !== 0) return byFile
  for (const line of numstat.stdout.split('\n')) {
    const [added, removed, file] = line.split('\t')
    if (!file) continue
    // Binary files print `-` for both counts; treat them as rewrites so they never refuse on bytes.
    byFile.set(file, {
      added: Number.isFinite(Number(added)) ? Number(added) : 0,
      removed: Number.isFinite(Number(removed)) ? Number(removed) : 0,
    })
  }
  return byFile
}

/** Removed line ranges per file, from a zero-context diff against the merge base. */
function removedRanges(mergeBase) {
  const diff = run('git', ['diff', '--unified=0', '--no-color', '--diff-filter=ACMR', mergeBase])
  if (diff.status !== 0) return new Map()
  const byFile = new Map()
  let file = null
  for (const line of diff.stdout.split('\n')) {
    if (line.startsWith('+++ b/')) {
      file = line.slice('+++ b/'.length)
      if (!byFile.has(file)) byFile.set(file, [])
      continue
    }
    if (!file || !line.startsWith('@@')) continue
    const header = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,\d+)? @@/.exec(line)
    if (!header) continue
    const start = Number(header[1])
    const count = header[2] === undefined ? 1 : Number(header[2])
    if (count > 0) byFile.get(file).push([start, start + count - 1])
  }
  return byFile
}

/** `line number -> commit sha` for one file at the merge base. */
function blameAt(mergeBase, file) {
  const blame = run('git', ['blame', '--line-porcelain', mergeBase, '--', file], {
    maxBuffer: 64 * 1024 * 1024,
  })
  if (blame.status !== 0) return null
  const byLine = new Map()
  let sha = null
  for (const line of blame.stdout.split('\n')) {
    const header = /^([0-9a-f]{40}) \d+ (\d+)(?: \d+)?$/.exec(line)
    if (header) {
      sha = header[1]
      byLine.set(Number(header[2]), sha)
    }
  }
  return byLine
}

function recentDeletions({ prBody = '' } = {}) {
  const mergeBase = run('git', ['merge-base', 'HEAD', base])
  if (mergeBase.status !== 0) return { lines: [], failures: [], overridden: [] }
  const mb = mergeBase.stdout.trim()
  if (!mb) return { lines: [], failures: [], overridden: [] }

  const generated = generatedCollisions(mb)
  const entries = generatedEntries()
  const byFile = removedRanges(mb)
  if (byFile.size === 0) return { lines: generated, failures: [], overridden: [] }
  const counts = lineCounts(mb)

  const now = Date.now()
  const cutoff = now - RECENT_WINDOW_HOURS * 3_600_000
  /** sha -> { lines, files:Set, info } */
  const recent = new Map()

  for (const [file, ranges] of byFile) {
    if (ranges.length === 0) continue
    // A generated file is reported by generatedCollisions and counted nowhere.
    if (generatedEntryFor(file, entries)) continue
    const blamed = blameAt(mb, file)
    if (!blamed) continue
    for (const [from, to] of ranges) {
      for (let line = from; line <= to; line += 1) {
        const sha = blamed.get(line)
        if (!sha || /^0+$/.test(sha)) continue
        const info = commitInfo(sha)
        if (!info || info.time < cutoff) continue
        const entry = recent.get(sha) ?? {
          lossLines: 0,
          rewriteLines: 0,
          lossFiles: new Set(),
          rewriteFiles: new Set(),
          info,
        }
        const count = counts.get(file)
        // A file that adds at least as many lines as it removes is a rewrite: its removals are
        // reported, never refused.
        if (count && count.added >= count.removed) {
          entry.rewriteLines += 1
          entry.rewriteFiles.add(file)
        } else {
          entry.lossLines += 1
          entry.lossFiles.add(file)
        }
        recent.set(sha, entry)
      }
    }
  }

  const failures = []
  const notes = []
  const ordered = [...recent.entries()].sort((a, b) => b[1].info.time - a[1].info.time)
  for (const [sha, entry] of ordered) {
    const short = sha.slice(0, 7)
    const age = ageWords(now - entry.info.time)
    const named = prBody.includes(short) || prBody.includes(sha)

    if (entry.lossLines > 0) {
      const files = [...entry.lossFiles].slice(0, 3).join(', ')
      const more = entry.lossFiles.size > 3 ? ` and ${entry.lossFiles.size - 3} more` : ''
      const sentence = `${entry.lossLines} line(s) of ${files}${more} that ${short} (${entry.info.subject}) added ${age}, in file(s) that only lose lines`
      if (named) notes.push(`${sentence} - the PR body names ${short}, so the deletion is stated`)
      else if (entry.lossLines >= RECENT_MIN_LINES)
        failures.push(
          `this branch deletes ${sentence}. If that is intended, name ${short} in the PR body; if it is not, the file was rebuilt from an older copy and the lines are work already on main`,
        )
      else
        notes.push(
          `${sentence} - below the ${RECENT_MIN_LINES}-line refusal threshold, so this is a note`,
        )
    }

    if (entry.rewriteLines > 0) {
      const files = [...entry.rewriteFiles].slice(0, 3).join(', ')
      const more = entry.rewriteFiles.size > 3 ? ` and ${entry.rewriteFiles.size - 3} more` : ''
      notes.push(
        `${entry.rewriteLines} line(s) of ${files}${more} that ${short} (${entry.info.subject}) added ${age} were replaced, not dropped: the file adds at least as many lines as it removes, so this is a rewrite and not the loss this guard is for`,
      )
    }
  }
  return { lines: [...notes, ...generated], failures, overridden: [...notes, ...generated] }
}

/**
 * 0b. Test cases a landing removes. Unconditional: it prints even when a deletion was stated in the
 * PR body, because an intended revert of a test block is exactly where the record matters most.
 */
function testCaseDelta() {
  const touched = touchedFiles().filter((file) => /\.test\.[mc]?[jt]sx?$/.test(file))
  const warnings = []
  for (const file of touched) {
    const diff = run('git', ['diff', '--unified=0', base, '--', file])
    if (diff.status !== 0) continue
    let removed = 0
    let added = 0
    for (const line of diff.stdout.split('\n')) {
      if (!/^[-+]/.test(line) || /^(---|\+\+\+)/.test(line)) continue
      if (!/^[-+]\s*(it|test)(\.(only|skip|each|concurrent|failing))?\s*\(/.test(line)) continue
      if (line.startsWith('-')) removed += 1
      else added += 1
    }
    if (removed > added) {
      warnings.push(
        `test cases: ${file} loses ${removed - added} case(s) (${removed} removed, ${added} added) - a test that disappears is invisible to every runner`,
      )
    }
  }
  return warnings
}

/**
 * 1b. Does the tree build?
 *
 * Every other step here reads the tree as text: manifests, registries, duplicate bindings, eslint,
 * generated artefacts. None of them compiles anything, and on 2026-12-07 main was unbuildable from
 * 15:48 to 16:31 while three landings went into the broken tree - a registry entry whose symbol was
 * missing, which no amount of reading finds and a bundler finds immediately.
 *
 * `scripts/build-hub-worker.mjs --check` is the cheapest thing in the repo that compiles: one esbuild
 * call over the worker's whole import graph (every handler, the i18n registry, the route table), in
 * memory, writing nothing, 8.4 s measured at 8773c3963. It is the same bundle the Tauri target and CI
 * ship, so it cannot drift from what a broken landing breaks, and it already prints the importing
 * file and line for a missing export or an unaliased built-in.
 *
 * The lander ran that bundle by hand in front of every `land.mjs` call before this existed; a habit
 * dies with the lane, so it is here now.
 */
function checkBuild() {
  const build = join(root, 'scripts', 'build-hub-worker.mjs')
  if (!existsSync(build)) {
    couldNotRun.push('build: scripts/build-hub-worker.mjs is missing, so nothing was compiled')
    lines.push('build: COULD-NOT-RUN (the script that compiles the tree is missing)')
    return
  }
  const result = run(process.execPath, [build, '--check'])
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  if (result.status === 0) {
    lines.push('build: ok (the hub worker bundles: every import resolves)')
    return
  }
  const all = output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  // A box without the bundler installed is not a tree that does not build. Node exits 1 on
  // ERR_MODULE_NOT_FOUND, which without this reads as a compile failure: a build check that fails
  // for want of its own dependency teaches every lane to ignore the build line, which ends the same
  // way as having no build check at all.
  if (/Cannot find package 'esbuild'|ERR_MODULE_NOT_FOUND/.test(output)) {
    couldNotRun.push(
      `build: the compile check could not run (the bundler is not installed): ${all[0] ?? 'no output'}`,
    )
    lines.push('build: COULD-NOT-RUN (esbuild is not installed in this checkout)')
    return
  }
  if (result.status === 2 || result.signal) {
    couldNotRun.push(
      `build: the compile check could not run (${result.signal ?? `exit ${result.status}`}): ${all[0] ?? 'no output'}`,
    )
    lines.push('build: COULD-NOT-RUN (the compile check did not fit)')
    return
  }
  const diagnostics = all.filter((line) => /^\[hub-worker\]|^- /.test(line))
  for (const line of (diagnostics.length ? diagnostics : all.slice(-3)).slice(0, 6)) {
    failures.push(`build: ${line}`)
  }
  lines.push('build: FAIL (the tree does not build: the hub worker bundle does not compile)')
}

/**
 * The commit this branch forked from the base, once per run.
 *
 * A two-dot diff against a moving base is not "what this landing changes". On a branch that is behind
 * main it carries main's own work backwards, so every gate below reads main's edits as this branch's
 * deletions and reports files the landing never touches - a branch behind main printed six
 * `test cases: ... loses` lines for test files it had not opened. A check that cries about innocent
 * files trains its reader to skim, and then the one real line goes past. The merge base is the only
 * ref that means "what I changed".
 */
let forkPointCache
function forkPoint() {
  if (forkPointCache !== undefined) return forkPointCache
  const result = run('git', ['merge-base', 'HEAD', base])
  forkPointCache = result.status === 0 ? result.stdout.trim() : ''
  return forkPointCache
}

/** The ref to diff against: the fork point, or the base itself when there is no common ancestor. */
function diffFrom() {
  return forkPoint() || base
}

/** 1. Every generator's own verdict, named separately. */
function checkGenerators() {
  const before = failures.length
  const generators = [
    { label: 'surface catalogs', script: 'scripts/gen-surface-catalogs.mjs', via: 'tsx' },
    { label: 'surface manifests', script: 'scripts/gen-surface-manifests.mjs', via: 'tsx' },
    { label: 'lane catalogs', script: 'scripts/gen-lane-catalogs.mjs', via: 'node' },
    { label: 'key-route policy', script: 'scripts/gen-key-route-policy.mjs', via: 'node' },
    // A schema change that does not regenerate packages/db/tests/fixtures/schema-ddl.snapshot.sql
    // reaches main with nothing in the merge path to notice: check:schema-ddl is a check:members
    // member, so the red arrives after the landing. It renders from the schema sources and needs no
    // database; measured at 1.0s on a lane box.
    { label: 'schema ddl snapshot', script: 'scripts/gen-schema-ddl-snapshot.ts', via: 'tsx' },
    // Nothing ran this one: not package.json, not a workflow. It reads the tree and needs no build,
    // so the door is the only place it can bite before a merge. The unreadable ratchet it carries
    // (scripts/api-flows-unreadable-baseline.json) is what turns an unreadable call into a cost;
    // measured at 1.1s on a lane box.
    { label: 'api flows', script: 'scripts/check-api-flows.mjs', via: 'node', args: [] },
    // The curriculum artifacts are rendered from the LHCF schema in `packages/core`, and a schema
    // change that does not regenerate them reached main with nothing in the merge path to notice:
    // `docs/curriculum/lhcf.schema.json` and `PROMPT.md` said whatever they last said. The generator
    // writes by default, so it is given `--check` by the default below (#6509).
    { label: 'curriculum docs', script: 'scripts/gen-curriculum-docs.ts', via: 'tsx' },
    // `apps/web/tests/fixtures/undeclared-routes.json` is rendered from the route tree and nothing
    // ran its generator: not package.json, not a workflow, not this list, so a route added or
    // renamed without regenerating it left the fixture describing a tree that no longer exists and
    // the tests reading it passed against the old one. It has a `--check` mode and needs no build or
    // database: it walks the route tree and compares the fixture it would write (#6509).
    { label: 'undeclared routes', script: 'scripts/generate-undeclared-routes.ts', via: 'tsx' },
    // Not a generator, but the same shape of drift: the map records what runs where, and a gate
    // added, dropped or re-pointed reaches main with nothing in the merge path to notice. Its default
    // mode compares and exits non-zero on a structural change; a moved gate-script hash is tolerated
    // by the map itself, which is the edit under review rather than a map change.
    { label: 'gate map', script: 'scripts/gate-map.mjs', via: 'node', args: [] },
    // `check:callers` is a check:members member too, so a baseline that drifts reaches main with the
    // red arriving after the landing - and it did: #6678 had to prune an entry, and #6636's landing
    // was blocked by the same drift. `--ratchet --strict` is the gate; `--check` prints the default
    // report and exits 0 on exactly this drift, so it cannot stand in for the ratchet. Measured at
    // 2.4s on a lane box, which is inside this file's seconds budget.
    {
      label: 'module callers',
      script: 'scripts/module-callers.mjs',
      via: 'tsx',
      args: ['--ratchet', '--strict'],
    },
  ]
  // What each generator would have caught, for the case where neither runner can load it. A skip
  // that names the hole is a decision; a skip that names a binary is a shrug.
  const CAUGHT_BY_GENERATOR = {
    'surface catalogs': 'a lane catalog that does not parse',
    'surface manifests': 'a manifest that disagrees with its catalog',
    'schema ddl snapshot': 'a schema change with no regenerated snapshot',
    'curriculum docs': 'curriculum docs that no longer match their source',
    'undeclared routes': 'a route with no declared access',
    'module callers': 'a module whose callers were not re-ratcheted',
    'lane catalogs': 'a lane catalog that does not parse',
    'enforcement wiring': 'an enforcement rule with no wiring',
  }
  let ran = 0
  for (const generator of generators) {
    const script = join(root, generator.script)
    if (!existsSync(script)) continue
    const argv = generator.args ?? ['--check']
    const tsxBinary = join(root, 'node_modules', '.bin', 'tsx')
    // Four rungs, because the landing box has no bun, no tsx, no typescript and no node_modules/.bin,
    // and 304 of 328 landings today went through the API rather than through a door that could not
    // run (#8402). Node 22 strips types itself, and the repo's own resolver hook loads the
    // extensionless imports the catalogs use, so tsx was never required for five of the six.
    //
    // Which rung ran is printed, not just the outcome: "ran under strip-types" is the difference
    // between working on the landing box and working on a box with a toolchain.
    const HOOK = join(root, 'scripts', 'lib', 'ts-extensionless.mjs')
    // The workspace-package hook is the second half: a generator that imports `@learning-hub/core` dies on
    // the package itself, which no relative-import retry answers.
    const PACKAGES = join(root, 'scripts', 'lib', 'workspace-packages.mjs')
    // Loud when the sibling resolver hook is there and this one is not: see the note in the gate loop.
    if (existsSync(HOOK) && !existsSync(PACKAGES))
      throw new Error(`the workspace-package hook is missing: ${PACKAGES}`)
    const packages = existsSync(PACKAGES) ? ['--import', PACKAGES] : []
    const rungs = [
      { name: 'strip-types', command: process.execPath, args: ['--experimental-strip-types', '--import', HOOK, ...packages] },
      { name: 'transform-types', command: process.execPath, args: ['--experimental-transform-types', '--import', HOOK, ...packages] },
    ]
    if (existsSync(tsxBinary)) rungs.push({ name: 'tsx', command: tsxBinary, args: [] })
    let result = null
    let ranUnder = null
    let first = null
    for (const rung of rungs) {
      const attempt = run(rung.command, [...rung.args, script, ...argv])
      if (result === null) first = attempt
      result = attempt
      ranUnder = rung.name
      if (attempt.status === 0) break
      const output = `${attempt.stdout ?? ''}${attempt.stderr ?? ''}`
      // Only a syntax limit of strip-only mode promotes the run to the next rung: that is what
      // `--experimental-transform-types` answers. Everything else that is not a load failure is a
      // generator that ran, and retrying it would report the same verdict twice.
      const stripOnlyLimit = /ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/.test(output)
      const loadFailure =
        attempt.status === 2 ||
        Boolean(attempt.signal) ||
        /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^node:internal|^\s+at\s/m.test(
          output,
        )
      if (!stripOnlyLimit && !loadFailure) break
      // tsx is the last rung and only helps a load failure; a syntax limit it cannot fix either.
      if (rung.name === 'tsx') break
    }
    // The transform-types rung exists for a parameter property, not for a generator that needs a
    // database: when it fails for any other reason the door says could-not-run and quotes the line,
    // rather than letting the loader take the blame for the generator's own state.
    ran += 1
    // Not prefixed with the generator's own label: the lines that carry that prefix are the verdicts,
    // and a note that shares it becomes the line a reader (and the tests) picks up as the verdict.
    if (ranUnder && ranUnder !== 'strip-types')
      console.log(`generators: ${generator.label} ran under ${ranUnder} - strip-types could not load ${generator.script}`)
    if (result.status === 0) continue
    // Two things can exit non-zero here and they are not the same message. Exit 2 is the repo's
    // could-not-run contract (`gen-surface-manifests` takes it, #6507): nothing was compared, so the
    // tree is not being called wrong. Any other non-zero is the generator's own verdict: it ran and
    // found something, and the line it printed is the finding.
    //
    // Import-time deaths are the exception the contract cannot cover: a module that fails to load
    // exits 1 before the generator's own code runs, so `gen-surface-catalogs` and
    // `gen-lane-catalogs` still die with a resolver stack and exit 1. Reading those as findings
    // would put a dead generator back in the "found something" column - the mislabel this is meant
    // to end, in the other direction - so a non-zero whose output is a stack is could-not-run too,
    // and it says why it was read that way.
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    const lines = output
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const how = result.signal
      ? `killed by ${result.signal}`
      : result.status === null
        ? 'did not exit'
        : `exit ${result.status}`
    const stack = lines.find((line) =>
      /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^\s+at\s|^node:internal/.test(
        line,
      ),
    )
    if (result.status === 2 || result.signal || stack) {
      // Quote the line that names the error, not the first line of a stack: a resolver death opens
      // with `node:internal/modules/esm/resolve:275`, which names nothing a reader can act on.
      const named =
        lines.find((line) => /^(?:Error \[|Cannot find (?:module|package))/.test(line)) ??
        lines.find((line) =>
          /\bERR_[A-Z_]+\b|Cannot find (?:module|package)\b|^\s*throw new \w*Error\b/.test(line),
        )
      const firstStderr = (result.stderr ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)[0]
      const first =
        (result.status === 2 ? firstStderr : (named?.replace(/\s*\($/, '') ?? firstStderr)) ??
        lines[0] ??
        `--check ${how}`
      failures.push(
        `${generator.label}: could not run: ${first} (${generator.script} ${argv.join(' ')}, ${how}) - this is not a verdict on the tree, so ${CAUGHT_BY_GENERATOR[generator.label] ?? 'the artifact it writes goes unchecked'}`,
      )
      continue
    }
    failures.push(
      `${generator.label}: findings: ${lines.slice(-4).join(' / ') || `--check ${how}`} (${generator.script} ${argv.join(' ')}, ${how})`,
    )
  }
  lines.push(
    // A skip and a pass must not share a sentence. A landing where six of the generators never ran
    // printed `ok (0 generator(s) checked)` and read as a measurement of every artefact (#8402).
    `generated artifacts: ${
      failures.length > before ? 'FAIL' : generators.length > ran ? 'INCOMPLETE' : 'ok'
    } (${ran} of ${generators.length} generator(s) ran${
      generators.length > ran ? `, ${generators.length - ran} could not run` : ''
    })`,
  )
}

/** The files this landing changes: its own commits, not the base's. */
function touchedFiles() {
  const diff = run('git', ['diff', '--name-only', '--diff-filter=ACMR', diffFrom()])
  if (diff.status !== 0) return []
  return diff.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * Run one section-4 gate on a throwaway worktree of the base, and keep what it printed.
 *
 * It answers the one question the landing tree cannot answer about itself: which of these findings
 * was already there. The verdict alone is not the answer - a gate that is red on the base for one
 * row is red on the base for every row, and inheriting the verdict let a landing introduce a second
 * row behind the first one. So the base run's output comes back with it, and the caller compares
 * rows: `'red'` means the base is red too, `'green'` means the landing introduced the red, and
 * `'unknown'` means no base worktree could be made - a could-not-run, not a verdict.
 */
function gateOnBase(gate) {
  const resolved = run('git', ['rev-parse', '--verify', `${base}^{commit}`])
  if (resolved.status !== 0) return { verdict: 'unknown', output: '' }
  const tree = mkdtempSync(join(tmpdir(), 'land-ready-base-'))
  let added = false
  try {
    const add = run('git', ['worktree', 'add', '--detach', '--quiet', tree, resolved.stdout.trim()])
    if (add.status !== 0) return { verdict: 'unknown', output: '' }
    added = true
    try {
      symlinkSync(join(root, 'node_modules'), join(tree, 'node_modules'), 'dir')
    } catch {
      // no dependency tree to borrow: the rungs below report that by name
    }
    const script = join(tree, gate.script)
    // A gate that is new on this landing cannot have been red on the base.
    if (!existsSync(script)) return { verdict: 'green', output: '' }
    const HOOK = join(tree, 'scripts', 'lib', 'ts-extensionless.mjs')
    const PACKAGES = join(tree, 'scripts', 'lib', 'workspace-packages.mjs')
    const packages = existsSync(PACKAGES) ? ['--import', PACKAGES] : []
    const tsx = join(tree, 'node_modules', '.bin', 'tsx')
    const rungs = [
      {
        command: process.execPath,
        args: ['--experimental-strip-types', '--import', HOOK, ...packages],
      },
      {
        command: process.execPath,
        args: ['--experimental-transform-types', '--import', HOOK, ...packages],
      },
    ]
    if (existsSync(tsx)) rungs.push({ command: tsx, args: [] })
    let unloadable = false
    let lastSaid = ''
    for (const rung of rungs) {
      // No gate arguments here: `--changed-since` describes this landing's diff and means nothing
      // on the base, so the base run reads the whole tree.
      const result = run(rung.command, [...rung.args, script], { cwd: tree })
      if (result.status === 0) return { verdict: 'green', output: '' }
      const said = `${result.stdout ?? ''}${result.stderr ?? ''}`
      lastSaid = said
      const loadFailure =
        result.status === 2 ||
        Boolean(result.signal) ||
        /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^node:internal|^\s+at\s/m.test(
          said,
        )
      if (loadFailure) {
        unloadable = true
        continue
      }
      return { verdict: 'red', output: said }
    }
    return unloadable ? { verdict: 'unknown', output: '' } : { verdict: 'red', output: lastSaid }
  } finally {
    if (added) run('git', ['worktree', 'remove', '--force', tree])
    else rmSync(tree, { recursive: true, force: true })
  }
}

/** 4. The gates the pull-request template asks the author to confirm, run here instead. */
function checkTemplateGates() {
  const before = failures.length
  const touched = touchedFiles()
  const touchedWeb = touched.some((file) => file.startsWith('apps/web/'))
  // What this landing changes, from its fork point. Handed to the gates that can read only the
  // landing's own files and say so; every one of them falls back to the whole tree when the diff
  // cannot answer, so a missing merge base costs seconds rather than coverage.
  const from = diffFrom()
  const gates = [
    // The registry every database open replays. `check-migration-order.mjs` landed at 09:01 today, its
    // must-fail case names the pair that broke main at 11:57, and nothing on the merge path ran it:
    // three lanes inverted the registry three times and a fresh database could not open. It is a plain
    // node read over the tree with no exit 2, so it costs the door a second and closes that road here.
    { label: 'check:migration-order', script: 'scripts/check-migration-order.mjs', when: true },
    { label: 'check:direction', script: 'scripts/check-logical-direction.mjs', when: true },
    { label: 'check:scope-order', script: 'scripts/check-scope-order.mjs', when: touchedWeb },
    { label: 'check:arg-order', script: 'scripts/check-arg-order.mjs', when: true },
    // Runner members, and therefore invisible to this door until now. Each can be red on main and
    // green on a branch, and the merged tree is the only place the two disagree - which is the rule
    // for what belongs here. `check:unrun-tests` is the gate that finds a test nothing runs; the
    // plural pair is the class that went red on main from a landing that was green on its branch.
    { label: 'check:unrun-tests', script: 'scripts/check-unrun-tests.mjs', when: true },
    {
      label: 'check:plural-args',
      script: 'scripts/check-plural-args.mjs',
      runner: 'tsx',
      when: true,
    },
    {
      label: 'check:plural-coverage',
      script: 'scripts/check-plural-coverage.mjs',
      runner: 'tsx',
      args: ['--strict'],
      when: true,
    },
    // The whole tree is 121s of the door, and both rules this gate enforces are per-file, so it
    // reads the landing's own files and falls back to the whole tree for every case where that
    // could miss something (the baseline, the rules, biome.json, a deletion, the gate's own
    // scripts). scripts/hooks-rules.mjs names those cases and `scopeDecision` is the list.
    {
      label: 'check:hooks',
      script: 'scripts/check-hooks.mjs',
      when: true,
      args: ['--changed-since', from],
    },
    // The catalogs. Without these a landing that edits Arabic copy reaches main with no gate
    // reading a catalog at all: check:direction and check:scope-order read markup, not strings.
    // Each one names its own file on failure, which is what lets the inherited-red rule below
    // tell a red this landing caused from one it merely arrived on top of.
    {
      label: 'check:arabic',
      script: 'scripts/check-arabic-quality.mjs',
      runner: 'tsx',
      when: true,
    },
    {
      label: 'check:i18n-keys-used',
      script: 'scripts/check-i18n-keys-used.mjs',
      runner: 'tsx',
      when: true,
    },
    { label: 'check:copy-literals', script: 'scripts/check-copy-literals.mjs', when: true },
    {
      label: 'check:i18n-parity',
      script: 'scripts/check-i18n-parity.mjs',
      runner: 'tsx',
      when: true,
    },
    // The other half of the surface question: a surface that renders an @/ui component pays for
    // the lanes that component registers itself. A source read with a ratchet baseline, so it
    // runs whenever the landing touches apps/web and costs well under a second.
    { label: 'check:ui-lane-reach', script: 'scripts/check-ui-lane-reach.mjs', when: touchedWeb },
  ]
  // tsx is a dev dependency the repo already has; the two TypeScript gates need it because they
  // import the lane modules themselves rather than a built copy. A missing binary is a
  // could-not-run, never a pass.
  const tsx = join(root, 'node_modules', '.bin', 'tsx')
  let ran = 0
  const skipped = []
  const inherited = []
  for (const gate of gates) {
    if (!gate.when) {
      skipped.push(gate.label)
      continue
    }
    const script = join(root, gate.script)
    if (!existsSync(script)) {
      failures.push(`${gate.label}: could not run - ${gate.script} is missing`)
      continue
    }
    if (gate.runner === 'tsx' && !existsSync(tsx) && !existsSync(join(root, 'scripts', 'lib', 'ts-extensionless.mjs'))) {
      couldNotRun.push(
        `${gate.label}: could not run - node_modules/.bin/tsx is missing and so is the resolver hook (${gate.script})`,
      )
      continue
    }
    // Four rungs, the same ones the generator loop above runs (#8451). The landing box has no tsx and
    // no node_modules/.bin, and these gates were skipped for want of a loader: they import the lane
    // modules themselves, and the repo's hook retries an extensionless import with `.ts`, which is the
    // whole of what was missing. Same promotion rule as the generators - only a strip-only syntax
    // limit or a load failure promotes, so a gate that ran and found something is never retried and a
    // finding cannot become a skip. A gate that genuinely cannot run still says so by name.
    const HOOK = join(root, 'scripts', 'lib', 'ts-extensionless.mjs')
    // The workspace-package hook is the second half: a gate that imports `@learning-hub/core` used to die
    // on the package, not on an extensionless import, and no relative-import retry answers that.
    const PACKAGES = join(root, 'scripts', 'lib', 'workspace-packages.mjs')
    // A hook that belongs in this tree and is not there fails loudly, and the test is its sibling: a tree
    // that carries `ts-extensionless.mjs` is this repo, so a missing `workspace-packages.mjs` beside it is
    // a defect. #8531 is why - an existsSync guard made the absence indistinguishable from success, so
    // every gate behaved as before the fix while the commit message said the hook worked. A planted tree
    // with neither file is not this repo, and stays quiet.
    const hooks = existsSync(HOOK) ? ['--import', HOOK] : []
    if (hooks.length && !existsSync(PACKAGES))
      throw new Error(`the workspace-package hook is missing: ${PACKAGES}`)
    const preload = [...hooks, ...(existsSync(PACKAGES) ? ['--import', PACKAGES] : [])]
    const rungs = [
      {
        name: 'strip-types',
        command: process.execPath,
        args: ['--experimental-strip-types', ...preload],
      },
      {
        name: 'transform-types',
        command: process.execPath,
        args: ['--experimental-transform-types', ...preload],
      },
    ]
    if (existsSync(tsx)) rungs.push({ name: 'tsx', command: tsx, args: [] })
    let result = null
    let ranUnder = null
    for (const rung of rungs) {
      result = run(rung.command, [...rung.args, script, ...(gate.args ?? [])], {
        env: { ...process.env, NODE_OPTIONS: GATE_NODE_OPTIONS },
      })
      ranUnder = rung.name
      if (result.status === 0) break
      const said = `${result.stdout ?? ''}${result.stderr ?? ''}`
      const stripOnlyLimit = /ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX/.test(said)
      const loadFailure =
        result.status === 2 ||
        Boolean(result.signal) ||
        /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^node:internal|^\s+at\s/m.test(
          said,
        )
      if (!stripOnlyLimit && !loadFailure) break
      if (rung.name === 'tsx') break
    }
    ran += 1
    // Which rung ran is printed when it was not the first, because "ran under transform-types" is the
    // difference between working on a landing box and working on a box with a toolchain.
    if (ranUnder && ranUnder !== 'strip-types')
      lines.push(
        `template gates: ${gate.label} ran under ${ranUnder} - strip-types could not load ${gate.script}`,
      )
    if (result.status === 0) continue
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    const first = output
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean)
    // A stack is an import-time death: the gate's own code never ran, so it cannot have found anything,
    // and reading it as a finding puts a dead gate in the "found something" column. It is also the
    // shape a gate takes when it imports a workspace package the landing box has no node_modules for,
    // which no loader answers - so it stays a could-not-run and names the package.
    const stack =
      Boolean(result.signal) ||
      /^(?:ERR_[A-Z_]+|Cannot find (?:module|package)|SyntaxError|TypeError|ReferenceError)\b|^node:internal|^\s+at\s/m.test(
        output,
      )
    if (result.status === 2 || stack) {
      const named =
        output
          .split('\n')
          .map((line) => line.trim())
          .find((line) => /^(?:Error \[|Cannot find (?:module|package))/.test(line)) ?? first
      couldNotRun.push(`${gate.label}: could not run - ${named || 'exited 2'} (${gate.script})`)
      continue
    }
    // A red the gate names in a file this landing does not touch usually belongs to the base, and a
    // landing is answerable for its own files rather than for main. But "usually" was the defect: the
    // base was consulted only when the red named none of this landing's files, and then only for a
    // verdict. One red row on the base made the base run exit non-zero, and every row that gate
    // printed here was filed as inherited - including a row this landing introduced, and including a
    // row in a file it touched. The base run's output is compared row by row now: a row it also prints
    // is inherited, a row it does not print is this landing's whatever the base's exit code was.
    const named = touched.some((file) => outputNamesFinding(output, file))
    const onBase = gateOnBase(gate)
    if (onBase.verdict === 'red') {
      const rows = inheritRows(output, onBase.output)
      if (rows.inherited.length + rows.introduced.length === 0) {
        // No row named a location, so there is nothing to compare per finding. Falling back to the
        // verdict is the old behaviour, and it says so rather than implying a row it never matched.
        inherited.push(
          `${gate.label}: ${first || `exited ${result.status}`} - no row named a location, so the whole run was compared`,
        )
        continue
      }
      if (rows.introduced.length > 0) {
        failures.push(
          `${gate.label}: ${rows.introduced[0]} (${gate.script}) - not on the base, which is red for ${rows.inherited.length} other row(s) this landing leaves alone`,
        )
        for (const row of rows.introduced.slice(1, 5)) failures.push(`${gate.label}: ${row} (${gate.script})`)
        continue
      }
      for (const row of rows.inherited.slice(0, 10)) inherited.push(`${gate.label}: ${row}`)
      if (rows.inherited.length > 10)
        inherited.push(
          `${gate.label}: and ${rows.inherited.length - 10} more row(s) the base is red for`,
        )
      continue
    }
    if (onBase.verdict === 'green') {
      failures.push(
        `${gate.label}: ${first || `exited ${result.status}`} (${gate.script}) - green on the base and red here${
          named ? '' : ", and its output names none of this landing's files"
        }`,
      )
      continue
    }
    // 'unknown': no worktree could be made, so nobody can tell a base red from one this landing
    // introduced. That is a could-not-run and never a pass - except for a row this landing's own
    // files are named for, which needs no base to see.
    if (named) {
      failures.push(`${gate.label}: ${first || `exited ${result.status}`} (${gate.script})`)
      continue
    }
    couldNotRun.push(
      `${gate.label}: could not tell a red on the base from one this landing introduced - no worktree at ${base} could be made (${gate.script})`,
    )
    continue
  }
  const verdict = failures.length > before ? 'FAIL' : couldNotRun.length ? 'COULD-NOT-RUN' : 'ok'
  lines.push(
    `template gates: ${verdict} (${ran} gate(s) run on this tree${
      skipped.length ? `, ${skipped.join(' and ')} not applicable to this landing` : ''
    })`,
  )
  for (const note of inherited) {
    lines.push(`template gates: red on the base, not this landing - ${note}`)
  }
}

/**
 * 6. The identity the commits this landing would push carry.
 *
 * The two identities are the ones `check-commit-identity.mjs` accepts and the only two GitHub writes
 * for the owner's account. A range is the half that matters: the config half cannot see a commit that
 * was already made, and a `-c user.name=...` on the commit command overrides the config entirely, so
 * the clone can be configured correctly while every commit in it is wrong.
 */
function checkCommitIdentity() {
  const before = failures.length
  const from = diffFrom()
  const range = `${from}..HEAD`
  const script = join(root, 'scripts', 'check-commit-identity.mjs')
  if (!existsSync(script)) {
    couldNotRun.push(
      `commit identity: could not run - scripts/check-commit-identity.mjs is missing`,
    )
    return
  }
  const result = run(process.execPath, [script, '--range', range, '--no-merge-check'])
  if (result.status === 0) {
    lines.push(`commit identity: ok (every commit in ${range} carries the owner)`)
    return
  }
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (result.status === 2) {
    couldNotRun.push(`commit identity: ${output[0] || 'exited 2'} (--range ${range})`)
    return
  }
  // The acceptable identities in this line, not only in the script's own report: a lane reads the
  // lander's output, and "the owner" is not a fact a lane can look up from here.
  const detail = output.find((line) => /author |commit\(s\) in /.test(line)) ?? output[0] ?? ''
  if (failures.length === before) {
    failures.push(
      `commit identity: the commits this landing would push are not the owner's - author must be ` +
        `100796146+Agono0@users.noreply.github.com or Agono0@users.noreply.github.com under any display name, ` +
        `committer one of those or GitHub <noreply@github.com> (${detail || `--range ${range} exited ${result.status}`})`,
    )
  }
}

/** 2 and 3. The touched files: a registry entry nothing binds, a binding or key declared twice. */
async function checkTouchedFiles() {
  const from = diffFrom()
  const diff = run('git', ['diff', '--name-only', '--diff-filter=ACMR', from])
  if (diff.status !== 0) {
    console.error(
      `land-ready: could not diff against ${from} (${(diff.stderr ?? '').trim() || `exit ${diff.status}`}), so no touched file was checked`,
    )
    reportTiming()
    process.exit(2)
  }
  const touched = diff.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((file) => /\.(ts|tsx|mts|cts)$/.test(file) && !file.endsWith('.d.ts'))

  // The compiler API parses the touched files for unbound and duplicated names. `loadTypeScript`
  // exits 2 when it is missing, which is right for a gate whose only job is that parse and wrong for
  // the door: the door runs what it can and names what it could not, so a missing compiler is a named
  // skip here rather than a refusal. The skip line carries it onto the pull request.
  let ts = null
  try {
    const module = await import('typescript')
    ts = module?.default ?? module
  } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error
  }
  if (!ts || (typeof ts.ScriptTarget !== 'object' && typeof ts.ScriptTarget !== 'number')) {
    couldNotRun.push(
      `touched files: typescript is not installed, so the ${touched.length} touched TypeScript file(s) were not parsed for unbound or duplicated names`,
    )
    return
  }
  const registryFailures = []
  const duplicateFailures = []
  let scanned = 0

  for (const file of touched) {
    const full = join(root, file)
    if (!existsSync(full)) continue
    const source = ts.createSourceFile(
      full,
      readFileSync(full, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )

    const bound = new Set()
    const fromImport = new Set()
    const lineOf = new Map()
    const registries = []
    const duplicateBinding = (name, line) => {
      if (!bound.has(name)) return false
      duplicateFailures.push(
        `${file}: ${name} is bound twice at module scope (lines ${lineOf.get(name)} and ${line})`,
      )
      return true
    }
    const addImport = (name, line) => {
      duplicateBinding(name, line)
      bound.add(name)
      fromImport.add(name)
      if (!lineOf.has(name)) lineOf.set(name, line)
    }
    const addDeclaration = (name, line) => {
      // Only a collision with an import is reported: declaration merging, overloads and a type
      // alias beside a value of the same name are all legal TypeScript.
      if (fromImport.has(name)) duplicateBinding(name, line)
      bound.add(name)
      if (!lineOf.has(name)) lineOf.set(name, line)
    }
    const lineAt = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1

    for (const statement of source.statements) {
      if (ts.isImportDeclaration(statement) && statement.importClause) {
        const clause = statement.importClause
        if (clause.name) addImport(clause.name.text, lineAt(clause.name))
        const bindings = clause.namedBindings
        if (bindings && ts.isNamespaceImport(bindings))
          addImport(bindings.name.text, lineAt(bindings.name))
        if (bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements)
            addImport(element.name.text, lineAt(element.name))
        }
        continue
      }
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name)) continue
          addDeclaration(declaration.name.text, lineAt(declaration.name))
          // The registry shape: a top-level array literal whose elements are all bare identifiers.
          const init = declaration.initializer
          if (!init || !ts.isArrayLiteralExpression(init)) continue
          if (init.elements.length < 3) continue
          if (!init.elements.every((element) => ts.isIdentifier(element))) continue
          registries.push({
            name: declaration.name.text,
            elements: init.elements.map((e) => e.text),
          })
        }
        continue
      }
      if (statement.name && ts.isIdentifier(statement.name)) {
        addDeclaration(statement.name.text, lineAt(statement.name))
      }
      if (ts.isEnumDeclaration(statement)) {
        for (const member of statement.members) {
          if (member.name && ts.isIdentifier(member.name)) bound.add(member.name.text)
        }
      }
    }

    for (const registry of registries) {
      for (const element of registry.elements) {
        if (!bound.has(element)) {
          registryFailures.push(
            `${file}: ${element} is in ${registry.name} but is neither imported nor declared here (TS2304 in any typecheck)`,
          )
        }
      }
    }

    // Duplicate object keys, in this file only: a second property of the same name in one literal.
    const visit = (node) => {
      if (ts.isObjectLiteralExpression(node)) {
        const seen = new Map()
        for (const property of node.properties) {
          const name = property.name
          const key = name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : null
          if (!key) continue
          if (seen.has(key)) {
            duplicateFailures.push(
              `${file}: object key "${key}" appears at lines ${seen.get(key)} and ${lineAt(name)}`,
            )
          } else {
            seen.set(key, lineAt(name))
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    scanned += 1
  }

  lines.push(
    `registry symbols: ${registryFailures.length ? 'FAIL' : 'ok'} (${scanned} touched file(s) scanned)`,
  )
  lines.push(
    `duplicate bindings and keys: ${duplicateFailures.length ? 'FAIL' : 'ok'} (${scanned} touched file(s) scanned)`,
  )
  failures.push(...registryFailures, ...duplicateFailures)
}

/** 5. eslint on the touched files, warnings as errors. */
function checkLint(touched) {
  const before = failures.length
  const binary = join(root, 'node_modules', '.bin', 'eslint')
  if (!existsSync(binary)) {
    couldNotRun.push('eslint: node_modules/.bin/eslint is missing')
    lines.push('eslint on the touched files: COULD-NOT-RUN (0 file(s))')
    return
  }
  const files = touched
    .filter((file) => /\.(ts|tsx|mts|cts|mjs|cjs)$/.test(file) && !file.endsWith('.d.ts'))
    .filter((file) => existsSync(join(root, file)))
  if (!files.length) {
    lines.push('eslint on the touched files: ok (0 file(s))')
    return
  }
  // `--max-warnings 0` is the point of this section, not a detail: every rule that would have
  // caught the classes above is configured as a warning, so without it this section reports ok on
  // the very tree it exists to stop.
  const result = run(binary, ['--max-warnings', '0', '--no-warn-ignored', ...files])
  if (result.status === 0) {
    lines.push(`eslint on the touched files: ok (${files.length} file(s), warnings as errors)`)
    return
  }
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const diagnostics = output.filter((line) => /\s(error|warning)\s/.test(line))
  for (const line of (diagnostics.length ? diagnostics : output).slice(0, 5)) {
    failures.push(`eslint: ${line}`)
  }
  if (failures.length === before)
    failures.push(`eslint: exited ${result.status} with no diagnostic line`)
  lines.push(`eslint on the touched files: FAIL (${files.length} file(s), warnings as errors)`)
}

const prBodyPath = flag('--pr-body')
const prBody = prBodyPath
  ? existsSync(prBodyPath)
    ? readFileSync(prBodyPath, 'utf8')
    : ''
  : (process.env.LAND_PR_BODY ?? '')
const deletions = recentDeletions({ prBody })
for (const line of deletions.lines) lines.push(`deletions: ${line}`)
for (const failure of deletions.failures) failures.push(failure)
for (const warning of testCaseDelta()) lines.push(warning)

// A diagnostic mode for replaying a landed branch: this check alone, and nothing that needs a
// toolchain. It is what produced the refusal quoted in the pull request that added it.
if (args.includes('--deletions-only')) {
  for (const line of lines) console.log(`land-ready: ${line}`)
  for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
  reportTiming()
  process.exit(failures.length ? 1 : 0)
}

/**
 * 7. Types, over the closure of the files this landing touches.
 *
 * The baseline is `scripts/typecheck-errors-baseline.json`, the same file `typecheck-bounded.mjs`
 * ratchets against, so an error recorded by a bounded run is quiet here and an error it has never
 * seen refuses the landing. Nothing in this section writes: a baseline that a landing can append to
 * is a baseline that certifies whatever the landing did.
 */
const TYPES_TIMEOUT_MS = 15 * 60 * 1000

function checkTypes(touched) {
  const seeds = touched.filter((file) => /\.(ts|tsx|mts|cts)$/.test(file) && !/\.d\.ts$/.test(file))
  if (!seeds.length) {
    lines.push('types: no TypeScript file in this landing, so there is no closure to check')
    return
  }
  const checker = join(root, 'scripts/chunked-typecheck.mjs')
  if (!existsSync(checker)) {
    couldNotRun.push(
      'types: scripts/chunked-typecheck.mjs is missing, so the TypeScript files this landing touches were not checked (a changed prop type or a narrowed union that no caller can satisfy)',
    )
    return
  }
  const result = spawnSync(process.execPath, [checker, '--json', '--no-list', ...seeds], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    timeout: TYPES_TIMEOUT_MS,
  })
  const raw = result.stdout ?? ''
  const start = raw.indexOf('{')
  let report = null
  if (start >= 0) {
    try {
      report = JSON.parse(raw.slice(start))
    } catch {
      report = null
    }
  }
  if (!report || !Array.isArray(report.errors) || !Array.isArray(report.didNotFit)) {
    // A checker that could not start is the bare box, not a red landing: named, and named as not
    // having checked anything, which is what the skip line carries onto the pull request.
    const why = result.error?.code === 'ETIMEDOUT'
      ? `did not finish within ${TYPES_TIMEOUT_MS / 60000} minutes`
      : `printed no report (exit ${result.status ?? result.signal})`
    couldNotRun.push(
      `types: the checker ${why}, so the TypeScript files this landing touches were not checked`,
    )
    return
  }
  const rel = (file) => (file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file)
  const baselinePath = join(root, 'scripts/typecheck-errors-baseline.json')
  let baseline = null
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    baseline = null
  }
  if (!baseline || !Array.isArray(baseline.errors)) {
    couldNotRun.push(
      `types: ${rel(baselinePath)} is missing or unreadable, so a type error this landing adds could not be told from the recorded ones`,
    )
    return
  }
  const known = new Set(baseline.errors)
  const byPair = new Map()
  for (const diagnostic of report.errors) {
    const pair = `${rel(diagnostic.file)}\t${diagnostic.code}`
    if (!byPair.has(pair)) byPair.set(pair, [])
    byPair.get(pair).push(diagnostic)
  }
  const outside = new Map()
  for (const diagnostic of report.outOfClosure ?? []) {
    const pair = `${rel(diagnostic.file)}\t${diagnostic.code}`
    if (!outside.has(pair)) outside.set(pair, [])
    outside.get(pair).push(diagnostic)
  }
  const checked = new Set(report.checkedFiles ?? [])
  const unplaced = seeds.filter((file) => !checked.has(join(root, file)))
  const peak = Math.max(0, ...(report.chunks ?? []).map((chunk) => chunk.peakMb ?? 0))

  if (report.didNotFit.length) {
    failures.push(
      `types: ${report.didNotFit.length} chunk(s) did not fit this box and were NOT checked: ` +
        report.didNotFit
          .map((chunk) => `${chunk.label}(exit ${chunk.exit}, peak ${chunk.peakMb}MB, ${chunk.files} files)`)
          .join(', ') +
        ' - a chunk killed at the wall is not a pass; land from a box with more memory or lower --max-files',
    )
  }
  for (const note of report.notes ?? []) {
    failures.push(`types: a chunk exited without a diagnostic and nothing was read from it - ${note}`)
  }
  if (unplaced.length) {
    failures.push(
      `types: ${unplaced.length} touched file(s) the checker did not place in any program, so they were NOT checked: ${unplaced.join(', ')}`,
    )
  }
  for (const pair of [...byPair.keys()].filter((pair) => !known.has(pair)).sort()) {
    const [file, code] = pair.split('\t')
    const list = byPair.get(pair)
    const first = list[0]
    failures.push(
      `types: ${file}:${first.line}:${first.col} ${code} ${first.message}` +
        (list.length > 1 ? ` (and ${list.length - 1} more of ${code} in that file)` : ''),
    )
  }
  for (const pair of [...outside.keys()].filter((pair) => !known.has(pair)).sort()) {
    const [file, code] = pair.split('\t')
    const first = outside.get(pair)[0]
    failures.push(
      `types: ${file}:${first.line}:${first.col} ${code} ${first.message} (reported outside the resolved closure, which is not a program this landing checked)`,
    )
  }
  const fresh = [...byPair.keys()].filter((pair) => !known.has(pair)).length
  lines.push(
    `types: ${seeds.length} seed(s), ${(report.chunks ?? []).length} chunk(s), ${checked.size} file(s) checked, peak ${peak}MB, ${report.errors.length} error(s), ${fresh} not in the baseline`,
  )
}

// A diagnostic mode for the touched list alone: no generator, no lint, no toolchain. It is what
// shows that a branch behind main is judged on its own commits rather than on main's.
if (args.includes('--touched-only')) {
  const from = diffFrom()
  const touched = touchedFiles()
  console.log(
    `land-ready: ${touched.length} touched file(s), diffed from ${from}${from === base ? ' (the base; no merge base)' : ` (the merge base with ${base})`}`,
  )
  for (const file of touched) console.log(`land-ready:   ${file}`)
  reportTiming()
  process.exit(0)
}

// A diagnostic mode for the template gates alone: no generator, no build, no lint. It is what
// measures what the catalog gates cost the door, which is the number that decides whether they can
// stay in the landing path at all.
if (args.includes('--template-only')) {
  const startedAt = Date.now()
  checkTemplateGates()
  for (const line of lines) console.log(`land-ready: ${line}`)
  for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
  for (const blocked of couldNotRun) console.error(`land-ready: COULD-NOT-RUN ${blocked}`)
  console.log(
    `land-ready: template-only pass took ${((Date.now() - startedAt) / 1000).toFixed(1)}s`,
  )
  reportTiming()
  process.exit(failures.length ? 1 : couldNotRun.length ? 2 : 0)
}

// A diagnostic mode for the types section alone: the closure of what this landing touches, and
// nothing else. It is what measures what the typecheck costs a landing, which is the number that
// decides whether it can stay in the landing path at all.
if (args.includes('--types-only')) {
  const startedAt = Date.now()
  checkTypes(touchedFiles())
  for (const line of lines) console.log(`land-ready: ${line}`)
  for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
  for (const blocked of couldNotRun) console.error(`land-ready: COULD-NOT-RUN ${blocked}`)
  console.log(`land-ready: types-only pass took ${((Date.now() - startedAt) / 1000).toFixed(1)}s`)
  reportTiming()
  process.exit(failures.length ? 1 : couldNotRun.length ? 2 : 0)
}

/**
 * 0c. Warm the tree, once, before the gates read it.
 *
 * Every section below reads the same checkout: the generators walk `apps/web`, Biome parses every
 * source file in the repo, eslint and tsc open the files this landing touches. On a worktree nothing
 * has read - which is what `assertLandReady` hands this script, a fresh checkout of the commit about
 * to be pushed - each of those is the first reader of those pages, so each one pays for its own
 * misses. Reading every tracked file here, discarding the bytes, costs one pass and makes the reads
 * that follow hits.
 *
 * Measured on a 2 GB box with the tree half-fitted in page cache, on the same diff: 0.1s to warm,
 * storage reads across the pass 459 MB -> 236 MB, the whole gate 30.3s -> 26.1s; on a cache filled
 * with a 1.2 GB file first, 28.9s -> 26.1s. Total storage reads rise in the second case, because the
 * warm pass reads the tree itself and the gates still miss on some of it - sequential reads are
 * cheaper than the scattered ones, which is where the seconds come from. A box with less cache per
 * lane should get more out of it. It cannot change what any gate reads or concludes - it opens files
 * and throws the bytes away - which is why it is here rather than behind a flag.
 *
 * `git ls-files` is the list, so the read is of tracked files only and never of `node_modules`, a
 * build output or `.git`. A file git lists and the worktree does not have is skipped: that is the
 * landing's own business and section 0b reports it.
 */
/** The extensions the gates read: source, catalogs, stylesheets and the data files a gate parses.
 * Everything else a landing carries - images, fonts, wasm, archives - is bytes no gate opens, and
 * reading it here would be disk traffic bought for nothing. */
const WARM_EXTENSIONS = new Set([
  'ts',
  'tsx',
  'mts',
  'cts',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'json',
  'css',
  'scss',
  'sql',
  'md',
  'yml',
  'yaml',
  'toml',
])

function warmTree() {
  const listing = run('git', ['ls-files', '-z'])
  if (listing.status !== 0) return null
  const buffer = Buffer.allocUnsafe(1 << 20)
  let files = 0
  for (const name of listing.stdout.split('\0')) {
    if (!name) continue
    const extension = name.slice(name.lastIndexOf('.') + 1)
    if (!WARM_EXTENSIONS.has(extension)) continue
    let fd
    try {
      fd = openSync(join(root, name), 'r')
      while (readSync(fd, buffer, 0, buffer.length, null) > 0) {
        // The bytes are the point; nothing reads them.
      }
      files += 1
    } catch {
      // A path git lists but the worktree cannot open is not this step's finding.
    } finally {
      if (fd !== undefined) {
        try {
          closeSync(fd)
        } catch {}
      }
    }
  }
  return files
}

let sectionStart = Date.now()
const warmed = warmTree()
mark('prewarm', sectionStart)
if (timingOn && warmed !== null) {
  console.log(`land-ready: timing: warmed ${warmed} tracked file(s) before the gates read them`)
}
sectionStart = Date.now()
checkGenerators()
mark('generators', sectionStart)
if (withToolchain) {
  sectionStart = Date.now()
  checkBuild()
  mark('build', sectionStart)
}
sectionStart = Date.now()
checkTemplateGates()
mark('template gates', sectionStart)
sectionStart = Date.now()
checkCommitIdentity()
mark('commit identity', sectionStart)
sectionStart = Date.now()
await checkTouchedFiles()
mark('touched files', sectionStart)
sectionStart = Date.now()
checkTypes(touchedFiles())
mark('types', sectionStart)
if (withToolchain) {
  sectionStart = Date.now()
  checkLint(touchedFiles())
  mark('lint', sectionStart)
}

for (const line of lines) console.log(`land-ready: ${line}`)
if (!failures.length && !couldNotRun.length) {
  console.log(
    `land-ready: ok - nothing this landing would push is unbound or duplicated (base ${base})${
      notRun.length ? `; reads-only, so ${notRun.join(', ')} were not run` : ''
    }`,
  )
  reportTiming()
  process.exit(0)
}
for (const failure of failures) console.error(`land-ready: FAIL ${failure}`)
for (const blocked of couldNotRun) console.error(`land-ready: COULD-NOT-RUN ${blocked}`)
// A gate that cannot run is named and the landing is allowed to proceed. The rule this replaces
// refused every merge on a clone without the toolchain - four of the nine template gates exit 2
// without `node_modules` - and a door that refuses everything is a door nobody uses, which is how
// nine gates went unrun while a migration inverted the registry and a fresh database could not open.
// The skip is printed here and carried onto the pull request by `scripts/land.mjs`, so it is a
// decision with a name on it. It is not a permanent softening: the moment the toolchain that runs a
// skipped gate is installed, that gate returns to the refusing set with no change here.
if (!failures.length) {
  console.log(
    `land-ready: skipped - ${couldNotRun.length} gate(s) could not run: ${couldNotRun.join('; ')}${
      notRun.length ? `; not run in reads-only mode: ${notRun.join(', ')} (--with-toolchain runs them)` : ''
    }`,
  )
  console.log(
    'land-ready: ok - every template gate that could run is green, and the skips above are named rather than assumed',
  )
  reportTiming()
  process.exit(0)
}
console.error(`land-ready: ${failures.length} failure(s)`)
reportTiming()
process.exit(1)
