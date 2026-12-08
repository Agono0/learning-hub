/**
 * land-ready has to tell "this tree is wrong" apart from "this check could not run", and treat the
 * second as a refusal. It did not always: a generator that died on a missing module read as a
 * generator that found nothing, and a landing went to main behind it.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, cpSync, symlinkSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findingRows, inheritRows, outputNamesFinding } from './lib/finding-location.mjs'

const here = dirname(fileURLToPath(import.meta.url))

/** A throwaway repo with land-ready in it, one planted generator, and a one-file change. */
function plantedRepo(generatorSource, { toolchain = true, checker = null, errorsBaseline = null } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  // The runner imports its own helpers; a planted repo without them dies before checking anything.
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  // Most cases borrow the real toolchain, because the checks that need typescript should not read as
  // could-not-run for want of an install. `toolchain: false` is the other box: the one the landing
  // lane actually has, where nothing is installed at all.
  if (toolchain) {
    try {
      symlinkSync(join(here, '..', 'node_modules'), join(root, 'node_modules'), 'dir')
    } catch {
      // A box without node_modules will fail these tests loudly on the typescript message instead.
    }
  }
  writeFileSync(join(root, 'scripts/gen-lane-catalogs.mjs'), generatorSource)
  // A landing's typecheck is a separate program that resolves closures and runs tsc; a planted repo
  // carries a stand-in that prints the report the door is written against, so these cases test the
  // door's reading of a report rather than the compiler's opinion of a throwaway tree.
  if (checker) writeFileSync(join(root, 'scripts/chunked-typecheck.mjs'), checker)
  if (errorsBaseline)
    writeFileSync(
      join(root, 'scripts/typecheck-errors-baseline.json'),
      JSON.stringify(errorsBaseline, null, 2),
    )
  writeFileSync(join(root, 'apps/web/example.ts'), 'export const a = 1\n')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  git('add', '-A')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD').trim()
  writeFileSync(join(root, 'apps/web/example.ts'), 'export const a = 2\n')
  git('add', '-A')
  git('commit', '-qm', 'change')
  return { root, base }
}

function landReady({ root, base }) {
  const result = spawnSync(
    process.execPath,
    [join(root, 'scripts', 'check-land-ready.mjs'), '--with-toolchain', '--root', root, '--base', base],
    { cwd: root, encoding: 'utf8' },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('a generator that cannot start is a refusal, and the reason is in the output', () => {
  const repo = plantedRepo("import absent from './this-module-does-not-exist.mjs'\n")
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0, 'land-ready must refuse a check that could not run')
  assert.match(output, /lane catalogs:/, 'the failing generator is named')
  assert.match(
    output,
    /ERR_MODULE_NOT_FOUND|Cannot find (module|package)/,
    'the reason is quoted, not swallowed',
  )
})

/**
 * The two failure modes have to read differently, because they mean different things: a generator
 * that could not run says nothing about the tree, and a generator that ran and found something is
 * the whole reason to stop. `land-ready` labelled every non-zero "the crash, not a verdict on the
 * tree", so a real finding on #6283 was read twice as a resolver problem.
 */
test('a finding reads as a finding, not as a crash', () => {
  const repo = plantedRepo(
    "console.log('registration coverage src/components/admin: 8 reachable lane(s)')\nprocess.exit(1)\n",
  )
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0)
  const line = output.split('\n').find((candidate) => candidate.includes('lane catalogs:')) ?? ''
  assert.match(line, /lane catalogs: findings: .*8 reachable lane\(s\)/, output)
  // Scoped to this generator: a planted repo has no check:direction or check:scope-order, so other
  // lines legitimately say could-not-run.
  assert.doesNotMatch(
    line,
    /could not run|not a verdict on the tree/,
    `a finding must not be called a crash:\n${line}`,
  )
})

test('the could-not-run message and the finding message are different text', () => {
  const broken = landReady(plantedRepo("import absent from './this-module-does-not-exist.mjs'\n"))
  const found = landReady(
    plantedRepo(
      "console.log('registration coverage src/components/admin: 8 reachable lane(s)')\nprocess.exit(1)\n",
    ),
  )
  const brokenLine = broken.output.split('\n').find((line) => line.includes('lane catalogs:')) ?? ''
  const foundLine = found.output.split('\n').find((line) => line.includes('lane catalogs:')) ?? ''
  assert.ok(brokenLine && foundLine, 'both runs have to name the generator')
  assert.notEqual(brokenLine, foundLine, 'the two failure modes must not print the same message')
  assert.match(brokenLine, /could not run: .* - this is not a verdict on the tree/)
  assert.match(foundLine, /findings: /)
})

test('a generator that takes the exit-2 contract is could-not-run, whatever it printed', () => {
  const repo = plantedRepo(
    "console.error('the surface graph has no entry for apps/web/app/x')\nprocess.exit(2)\n",
  )
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0)
  assert.match(output, /lane catalogs: could not run: the surface graph has no entry/, output)
  assert.match(output, /this is not a verdict on the tree/, output)
})

test('a tree that does not build is a refusal, named as a build failure', () => {
  const repo = plantedRepo("console.log('every lane catalog is current')\nprocess.exit(0)\n")
  // The compile check is the worker bundle; a planted one that fails is a tree that does not build.
  writeFileSync(
    join(repo.root, 'scripts/build-hub-worker.mjs'),
    "console.error('[hub-worker] bundle failed with 1 error(s)')\nconsole.error('  - No matching export in worker.ts for import panel')\nprocess.exit(1)\n",
  )
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0, 'a tree that does not build must be refused')
  assert.match(output, /land-ready: build: FAIL \(the tree does not build/, output)
  assert.match(output, /land-ready: FAIL build: /, 'the failure has to name the build step')
  assert.match(output, /No matching export/, 'the reason from the bundler is quoted, not swallowed')
})

test('a tree with no compile check is could-not-run, never clean', () => {
  const repo = plantedRepo("console.log('every lane catalog is current')\nprocess.exit(0)\n")
  const { output } = landReady(repo)
  assert.match(output, /land-ready: build: COULD-NOT-RUN/, output)
  assert.doesNotMatch(
    output,
    /land-ready: ok - nothing this landing would push/,
    'an absent compile check is not a clean tree',
  )
})

test('a generator that is current does not fail that step', () => {
  const repo = plantedRepo("console.log('every lane catalog is current')\nprocess.exit(0)\n")
  const { output } = landReady(repo)
  assert.doesNotMatch(output, /lane catalogs:/, 'a passing generator is not reported as a failure')
})

/**
 * A branch rebuilt from a stale copy deletes work already on main, and git records it as a normal
 * deletion: #6157 dropped 395 lines from a db test file that way with its base current to the
 * minute, so "is my base behind" would have passed it. These cases hold the signal that does work:
 * the removed lines, blamed at the merge base.
 */
function deletionRepo({ ageDays = 0, cases_ = 24 } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-del-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'packages/db/tests'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  const git = (args, env) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } })
  git(['init', '-q'])
  git(['config', 'user.email', 'test@example.com'])
  git(['config', 'user.name', 'test'])
  writeFileSync(join(root, 'README.md'), 'base\n')
  git(['add', '-A'])
  git(['commit', '-qm', 'base'])

  const cases = Array.from({ length: cases_ }, (_, i) => `it('case ${i}', () => {})`).join('\n')
  const testFile = join(root, 'packages/db/tests/example.test.ts')
  writeFileSync(testFile, `import { it } from 'vitest'\n${cases}\n`)
  const when = new Date(Date.now() - ageDays * 86_400_000).toISOString()
  git(['add', '-A'])
  git(['commit', '-qm', 'add the cases'], { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when })
  const adding = git(['rev-parse', 'HEAD']).trim()
  // The branch is cut here, so its base already holds the cases - which is the whole point: the base
  // is current and the file was still rebuilt from an older copy.
  const base = adding

  writeFileSync(testFile, `import { it } from 'vitest'\n`)
  git(['add', '-A'])
  git(['commit', '-qm', 'rebuild from an older copy'])
  return { root, base, adding: adding.slice(0, 7) }
}

function deletionsOnly(repo, prBody) {
  const args = [
    join(repo.root, 'scripts', 'check-land-ready.mjs'),
    '--with-toolchain',
    '--root',
    repo.root,
    '--base',
    repo.base,
    '--deletions-only',
  ]
  if (prBody !== undefined) {
    const path = join(repo.root, 'pr-body.md')
    writeFileSync(path, prBody)
    args.push('--pr-body', path)
  }
  const result = spawnSync(process.execPath, args, { cwd: repo.root, encoding: 'utf8' })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('a branch that deletes lines added minutes ago is refused, and the commit is named', () => {
  const repo = deletionRepo()
  const { status, output } = deletionsOnly(repo)
  assert.notEqual(status, 0, 'this is a refusal, not a note')
  assert.match(
    output,
    new RegExp(`deletes 24 line\\(s\\) of packages/db/tests/example.test.ts that ${repo.adding}`),
  )
  assert.match(
    output,
    /add the cases/,
    'the subject is quoted so a reader knows what is being undone',
  )
  assert.match(output, /minute\(s\) ago|hour\(s\) ago/, 'the age is stated')
})

test('the same deletion passes when the PR body names the commit it reverts', () => {
  const repo = deletionRepo()
  const { status, output } = deletionsOnly(repo, `This reverts ${repo.adding} on purpose.\n`)
  assert.equal(status, 0, 'a stated revert lands')
  assert.match(output, /deletions: .*the PR body names/)
})

test('a test block that disappears is reported even when the deletion is stated', () => {
  const repo = deletionRepo()
  const { output } = deletionsOnly(repo, `This reverts ${repo.adding} on purpose.\n`)
  assert.match(output, /test cases: packages\/db\/tests\/example\.test\.ts loses 24 case\(s\)/)
})

test('lines that landed before the window are not refused', () => {
  const repo = deletionRepo({ ageDays: 3 })
  const { status, output } = deletionsOnly(repo)
  assert.equal(status, 0, 'three-day-old lines are fair game')
  assert.doesNotMatch(output, /deletes 24 line/)
})

test('a line or two of recent churn is a note, not a refusal', () => {
  const repo = deletionRepo({ cases_: 3 })
  const { status, output } = deletionsOnly(repo)
  assert.equal(status, 0, 'ordinary churn on a file another lane touched is not a refusal')
  assert.match(output, /below the 20-line refusal threshold, so this is a note/)
})

test('a file that replaces recent lines with as many of its own is a note, not a refusal', () => {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-rewrite-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'packages/core'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git(['init', '-q'])
  git(['config', 'user.email', 'test@example.com'])
  git(['config', 'user.name', 'test'])
  writeFileSync(join(root, 'README.md'), 'base\n')
  git(['add', '-A'])
  git(['commit', '-qm', 'base'])

  const target = join(root, 'packages/core/restore.ts')
  const block = (tag) =>
    Array.from({ length: 30 }, (_, i) => `export const ${tag}${i} = ${i}`).join('\n')
  writeFileSync(target, `${block('old')}\n`)
  git(['add', '-A'])
  git(['commit', '-qm', 'the recent work'])
  const base = git(['rev-parse', 'HEAD']).trim()

  // The branch replaces the block with its own, adding as many lines as it removes.
  writeFileSync(target, `${block('next')}\n`)
  git(['add', '-A'])
  git(['commit', '-qm', 'rewrite the block'])

  const result = spawnSync(
    process.execPath,
    [
      join(root, 'scripts', 'check-land-ready.mjs'),
      '--with-toolchain',
      '--root',
      root,
      '--base',
      base,
      '--deletions-only',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  assert.equal(result.status, 0, 'a rewrite is not the loss this guard is for')
  assert.match(output, /were replaced, not dropped/)
  assert.match(output, /adds at least as many lines as it removes/)
})

test('a generated file this branch carries is reported when the base regenerated it too', () => {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-generated-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'packages/core'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  writeFileSync(
    join(root, 'scripts/generated-paths.json'),
    JSON.stringify({
      files: [{ path: 'packages/core/generated.json', generator: 'scripts/gen-thing.mjs' }],
    }),
  )
  const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git(['init', '-q'])
  git(['config', 'user.email', 'test@example.com'])
  git(['config', 'user.name', 'test'])
  const target = join(root, 'packages/core/generated.json')
  const rows = (tag, count) =>
    JSON.stringify(
      Array.from({ length: count }, (_, i) => `${tag}${i}`),
      null,
      2,
    )

  writeFileSync(join(root, 'README.md'), 'base\n')
  writeFileSync(target, rows('first', 30))
  git(['add', '-A'])
  git(['commit', '-qm', 'branch point'])
  git(['branch', '-M', 'work'])

  // main regenerates the same file after the branch point
  git(['checkout', '-qb', 'main'])
  writeFileSync(target, rows('regenerated', 40))
  git(['add', '-A'])
  git(['commit', '-qm', 'regenerate the file'])
  const regeneratedBy = git(['rev-parse', '--short', 'HEAD']).trim()

  // the branch carries its own, shorter copy - a regeneration, not a loss
  git(['checkout', '-q', 'work'])
  writeFileSync(target, rows('mine', 10))
  git(['add', '-A'])
  git(['commit', '-qm', 'my own regeneration'])

  const result = spawnSync(
    process.execPath,
    [
      join(root, 'scripts', 'check-land-ready.mjs'),
      '--root',
      root,
      '--base',
      'main',
      '--deletions-only',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  assert.equal(result.status, 0, 'a regenerated file is never refused on its line count')
  assert.match(
    output,
    /generated: packages\/core\/generated\.json is written by scripts\/gen-thing\.mjs/,
  )
  assert.match(output, new RegExp(`would undo ${regeneratedBy}`))
  assert.doesNotMatch(output, /FAIL/)
})

test("a branch behind the base is judged on its own commits, not on the base's", () => {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-fork-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  writeFileSync(join(root, 'apps/web/mine.ts'), 'export const a = 1\n')
  writeFileSync(join(root, 'apps/web/theirs.ts'), 'export const b = 1\n')
  git('add', '-A')
  git('commit', '-qm', 'branch point')
  git('branch', '-M', 'work')

  // main moves on, editing a file this branch never opens
  git('checkout', '-qb', 'main')
  writeFileSync(join(root, 'apps/web/theirs.ts'), 'export const b = 2\nexport const c = 3\n')
  git('add', '-A')
  git('commit', '-qm', 'main edits its own file')

  // the branch edits its own file, without merging main in
  git('checkout', '-q', 'work')
  writeFileSync(join(root, 'apps/web/mine.ts'), 'export const a = 2\n')
  git('add', '-A')
  git('commit', '-qm', 'the branch change')

  const result = spawnSync(
    process.execPath,
    [
      join(root, 'scripts', 'check-land-ready.mjs'),
      '--root',
      root,
      '--base',
      'main',
      '--touched-only',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  assert.equal(result.status, 0, output)
  assert.match(output, /apps\/web\/mine\.ts/, "the branch's own change is in the touched list")
  assert.doesNotMatch(
    output,
    /apps\/web\/theirs\.ts/,
    "a file only main touched is not this landing's work, so it must not be checked",
  )
})

/**
 * The state this tests: a landing that touches only the baseline file, on a tree where the gate's
 * output names that baseline in its advice and carries one finding in a file the landing does not
 * touch. The finding is inherited; the advice line is not a finding. Before the location comparison
 * this exact state was refused, and the baseline could not be updated through the door at all.
 */
test('a rule message naming the baseline is not a finding on the baseline', () => {
  const output = [
    '  apps/web/src/server/handlers/analytics/route.ts:49  inCurriculumWorkspace(cards.workspaceId, scope.workspaceId)',
    'check:arg-order: 15 new finding(s), 0 stale baseline entr(ies). The rule for a baseline entry is in scripts/arg-order-baseline.json.',
  ].join('\n')
  assert.equal(outputNamesFinding(output, 'scripts/arg-order-baseline.json'), false)
  assert.equal(outputNamesFinding(output, 'apps/web/src/server/handlers/analytics/route.ts'), true)
})

test('a finding line that does name the baseline is a finding on the baseline', () => {
  const output = '  scripts/arg-order-baseline.json:12  duplicate key'
  assert.equal(outputNamesFinding(output, 'scripts/arg-order-baseline.json'), true)
})

/**
 * The state this tests: a gate that is red on the base for one row, and a landing that introduces a
 * second row. The door compared one verdict per gate, so the base's non-zero exit inherited every row
 * the gate printed on the landing tree - the landing's own row went through behind the base's, and
 * nothing at the row level was ever compared. Both directions are asserted here.
 */
test('a row the base is red for is inherited, and a row it does not print is this landing\'s', () => {
  const rowA =
    'apps/web/src/server/handlers/curriculum/moderation/route.ts:28 declares no capability, and its gate asks for content.read'
  const rowB =
    'apps/web/src/server/handlers/curriculum/courses/[id]/slug/route.ts:26 declares capability courses.staff, and its gate asks for content.read'
  const split = inheritRows(`${rowA}\n${rowB}`, rowA)
  assert.deepEqual(split.inherited, [
    'apps/web/src/server/handlers/curriculum/moderation/route.ts declares no capability, and its gate asks for content.read',
  ])
  assert.deepEqual(split.introduced, [
    'apps/web/src/server/handlers/curriculum/courses/[id]/slug/route.ts declares capability courses.staff, and its gate asks for content.read',
  ])
})

test('a landing that only re-touches the base\'s red row is inherited, not refused', () => {
  const row = 'apps/web/src/server/handlers/curriculum/moderation/route.ts:28 declares no capability'
  const split = inheritRows(row, row)
  assert.deepEqual(split.inherited, [
    'apps/web/src/server/handlers/curriculum/moderation/route.ts declares no capability',
  ])
  assert.deepEqual(split.introduced, [])
})

test('a finding keeps its identity when lines move above it', () => {
  const split = inheritRows(
    'apps/web/src/x.ts:22 bg-amber-600 text-white',
    'apps/web/src/x.ts:12 bg-amber-600 text-white',
  )
  assert.deepEqual(split, {
    inherited: ['apps/web/src/x.ts bg-amber-600 text-white'],
    introduced: [],
  })
})

test('a gate that prints no location yields no rows, so the door compares the run and says so', () => {
  assert.deepEqual(findingRows('check:thing: 3 problems, none of them located\n'), [])
  assert.deepEqual(inheritRows('check:thing: 3 problems', 'check:thing: 3 problems'), {
    inherited: [],
    introduced: [],
  })
})

/**
 * The landing box has no bun, no tsx, no typescript and no `node_modules/.bin`, which is why 304 of
 * 328 landings today went through GitHub's squash API instead of the door - and why they landed with
 * no gate evidence. So the door has to run with nothing installed: a generator that cannot start is
 * refused by name, with what it would have caught and the line node printed, and a run where a
 * generator did not run is never reported as the artefacts being current (#8402).
 */
test('with nothing installed, a generator that cannot run is named and the run is not called ok', () => {
  const repo = plantedRepo("import absent from './this-module-does-not-exist.mjs'\n", {
    toolchain: false,
  })
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0, 'a generator that could not run must refuse the landing')
  assert.match(
    output,
    /lane catalogs: could not run:/,
    'the generator is named together with the reason',
  )
  assert.match(
    output,
    /a lane catalog that does not parse/,
    'and with what it would have caught, so the hole is a decision rather than a shrug',
  )
  assert.match(
    output,
    /node:internal|ERR_MODULE_NOT_FOUND|Cannot find (module|package)/,
    "and with node's own line rather than a summary",
  )
  assert.doesNotMatch(
    output,
    /generated artifacts: ok/,
    'a run in which a generator did not run is not a measurement of the artefacts',
  )
})

const CURRENT_GENERATOR = "console.log('every lane catalog is current')\nprocess.exit(0)\n"

/**
 * The report `scripts/chunked-typecheck.mjs --json` prints, narrowed to the fields the door reads.
 * The errors carry a line, a column, a code and a message; the file is the planted tree's touched
 * file, which is what the checker would have checked.
 */
function fakeChecker({ didNotFit = [], errors = [], notes = [], checked = true } = {}) {
  return `const file = process.cwd() + '/apps/web/example.ts'
const errors = ${JSON.stringify(errors)}.map((e) => ({ ...e, file }))
process.stdout.write(
  JSON.stringify({
    chunks: [{ label: 'web-1', files: 1, program: 1, exit: 0, wall: 1, peakMb: 1234, errors: errors.length }],
    checkedFiles: ${checked ? '[file]' : '[]'},
    didNotFit: ${JSON.stringify(didNotFit)},
    errors,
    notes: ${JSON.stringify(notes)},
    outOfClosure: [],
    exit: ${errors.length ? 1 : 0},
  }),
)
`
}

/**
 * A typecheck that did not finish is not a typecheck. `chunked-typecheck` already refuses to print a
 * clean result for a chunk killed at the memory wall (exit 3, `didNotFit`), but it exits 1 when a
 * chunk also reported an error - so a door that trusted the exit code alone would read a partially
 * unchecked run as an ordinary red and the unchecked files would disappear. The door refuses on
 * `didNotFit` itself, and on a touched file the checker did not place in any program.
 */
test('a chunk that did not fit is a refusal, not a skip', () => {
  const repo = plantedRepo(CURRENT_GENERATOR, {
    checker: fakeChecker({
      didNotFit: [{ label: 'web-1', exit: 137, peakMb: 1810, files: 600 }],
      checked: false,
    }),
    errorsBaseline: { errors: [] },
  })
  const { status, output } = landReady(repo)
  assert.equal(status, 1, 'a run that did not check every chunk must refuse the landing')
  assert.match(output, /types: 1 chunk\(s\) did not fit this box and were NOT checked/)
  assert.match(output, /web-1\(exit 137, peak 1810MB, 600 files\)/)
  assert.match(
    output,
    /touched file\(s\) the checker did not place in any program/,
    'and a file it never placed is refused by name too',
  )
})

test('an error the baseline lists stays quiet, and one it does not refuses with the line', () => {
  const repo = plantedRepo(CURRENT_GENERATOR, {
    checker: fakeChecker({
      errors: [
        { line: 1, col: 2, code: 'TS2322', message: 'the one already on main' },
        { line: 3, col: 4, code: 'TS2345', message: 'brand new on this landing' },
      ],
    }),
    errorsBaseline: { errorCount: 1, errors: ['apps/web/example.ts\tTS2322'] },
  })
  const { status, output } = landReady(repo)
  assert.equal(status, 1, 'a new type error must refuse the landing')
  assert.match(output, /FAIL types: apps\/web\/example\.ts:3:4 TS2345 brand new on this landing/)
  assert.doesNotMatch(
    output,
    /TS2322 the one already on main/,
    'an error the baseline records is not this landing failure',
  )
})

test('a checker that prints no report is named as having checked nothing', () => {
  const repo = plantedRepo(CURRENT_GENERATOR, { checker: 'process.exit(2)\n' })
  const { output } = landReady(repo)
  assert.match(
    output,
    /types: the checker printed no report \(exit 2\), so the TypeScript files this landing touches were not checked/,
    'a checker that could not start is named rather than read as a clean tree',
  )
  assert.doesNotMatch(output, /types: 1 seed\(s\)/, 'and it never reports a run it did not make')
})
