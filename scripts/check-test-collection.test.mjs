import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  childArgs,
  collectionVerdict,
  emptyDeclaration,
  emptySuiteLine,
  runPlan,
  scanArgs,
  suiteLine,
  suiteVerdict,
  summaryLine,
} from './check-test-collection.mjs'

const collected = (name) => ({
  name,
  status: 'passed',
  assertionResults: [{ status: 'passed', title: 'runs' }],
})
const failedButCollected = (name) => ({
  name,
  status: 'failed',
  assertionResults: [{ status: 'failed', title: 'does not run', failureMessages: ['boom'] }],
})
const neverCollected = (name) => ({
  name,
  status: 'failed',
  message: 'Failed to resolve import "@/app/does-not-exist"',
  assertionResults: [],
})
const collectedNothing = (name) => ({
  name,
  status: 'passed',
  numPassedTests: 0,
  numFailedTests: 0,
  assertionResults: [{ status: 'pending', title: 'needs a device this box does not have' }],
})

test('a file that never collected is named, and a file whose test failed is not', () => {
  const verdict = collectionVerdict({
    testResults: [
      collected('a.test.tsx'),
      failedButCollected('b.test.tsx'),
      neverCollected('c.test.tsx'),
    ],
  })
  assert.deepEqual(verdict.uncollected, ['c.test.tsx'])
  assert.equal(verdict.collected.length, 2)
  assert.equal(verdict.selected, 3)
  assert.match(summaryLine(verdict), /2 of 3 selected files collected, 1 did not collect/)
  assert.match(summaryLine(verdict), /c\.test\.tsx/)
})

test('a green run says the two counts agree', () => {
  const verdict = collectionVerdict({
    testResults: [collected('a.test.tsx'), collected('b.test.tsx')],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.equal(summaryLine(verdict), 'collection: 2 of 2 selected files collected')
})

test('a run that selected nothing is not a collection failure', () => {
  const verdict = collectionVerdict({ testResults: [] })
  assert.equal(verdict.uncollected.length, 0)
  assert.equal(summaryLine(verdict), 'collection: 0 files selected by this run')
})

test('a skipped file counts as collected, and is named as having executed nothing', () => {
  const verdict = collectionVerdict({
    testResults: [{ name: 's.test.tsx', status: 'pending', assertionResults: [] }],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.deepEqual(verdict.zeroExecuted, ['s.test.tsx'])
})

test('a file that collected and ran no test is named, not counted as exercised (#5824)', () => {
  const verdict = collectionVerdict({
    testResults: [collected('a.test.tsx'), collectedNothing('b.test.tsx')],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.deepEqual(verdict.zeroExecuted, ['b.test.tsx'])
  assert.match(summaryLine(verdict), /1 collected but executed no test/)
  assert.match(summaryLine(verdict), /b\.test\.tsx/)
})

test('a pass count with no case list still says the file ran something', () => {
  const verdict = collectionVerdict({
    testResults: [
      {
        name: 'c.test.tsx',
        status: 'passed',
        numPassedTests: 4,
        numFailedTests: 0,
        assertionResults: [],
      },
    ],
  })
  assert.deepEqual(verdict.zeroExecuted, [])
})

test('a green run names no file twice', () => {
  const verdict = collectionVerdict({ testResults: [collected('a.test.tsx')] })
  assert.deepEqual(verdict.zeroExecuted, [])
  assert.equal(summaryLine(verdict), 'collection: 1 of 1 selected files collected')
})

test('a report without testResults does not throw', () => {
  assert.equal(collectionVerdict({}).selected, 0)
  assert.equal(collectionVerdict(null).selected, 0)
})

test('the run own arguments split into filters, flags and their values', () => {
  const { filters, flags, values } = scanArgs([
    '--config',
    'vitest.dom.config.ts',
    '--project=dom',
    '--testNamePattern',
    'renders a list',
    '--passWithNoTests',
    'tests/dom/nav-console-capability.test.tsx',
    '--report',
    '/tmp/report.json',
  ])
  assert.deepEqual(filters, ['tests/dom/nav-console-capability.test.tsx'])
  assert.ok(flags.has('--passWithNoTests'))
  assert.equal(values.get('--config'), 'vitest.dom.config.ts')
  assert.equal(values.get('--project'), 'dom')
  // A pattern is not a path, so it must not reach the glob as a filter.
  assert.equal(values.get('--testNamePattern'), 'renders a list')
})

test('the subcommand the wrapper passes itself is not read as a file filter', () => {
  const { filters } = scanArgs(['--config', 'vitest.config.ts', 'run'])
  assert.deepEqual(filters, [])
})

test('a file the config selects that never reached the report is named', () => {
  const verdict = suiteVerdict(['/repo/a.test.tsx', '/repo/b.test.tsx'], ['/repo/a.test.tsx'])
  assert.deepEqual(verdict.neverReached, ['/repo/b.test.tsx'])
  assert.equal(verdict.suite, 2)
  assert.equal(verdict.reached, 1)
  assert.match(suiteLine(verdict), /1 of 2 files this config selects reached the report/)
  assert.match(suiteLine(verdict), /b\.test\.tsx/)
})

test('a run whose files all reached the report says the two counts agree', () => {
  const verdict = suiteVerdict(['/repo/a.test.tsx'], ['/repo/a.test.tsx'])
  assert.deepEqual(verdict.neverReached, [])
  assert.equal(suiteLine(verdict), 'suite: 1 of 1 files this config selects collected')
})

test('a named file that collected nothing is named, and a directory filter is not', () => {
  const missed = suiteVerdict(
    [],
    [],
    ['scripts/fixtures/vitest-collection-gap/cases/missed.case.ts'],
  )
  assert.equal(missed.namedNothing.length, 1)
  assert.match(suiteLine(missed), /named 1 file\(s\) that collected nothing/)

  const directory = suiteVerdict(
    ['/repo/tests/dom/a.test.tsx'],
    ['/repo/tests/dom/a.test.tsx'],
    ['tests/dom'],
  )
  assert.deepEqual(directory.namedNothing, [])
})

/**
 * The gate itself, against the fixture that reproduces the live instance: a config whose glob
 * collects `cases/**\/*.case.tsx` and not the `.ts` beside it. `--passWithNoTests` is what turned
 * "No test files found" into a green run, so it is what the case passes.
 */
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const GATE = join(ROOT, 'scripts', 'check-test-collection.mjs')
const FIXTURE_CONFIG = join('scripts', 'fixtures', 'vitest-collection-gap', 'vitest.config.mjs')
const FIXTURE_MISSED = join(
  'scripts',
  'fixtures',
  'vitest-collection-gap',
  'cases',
  'missed.case.ts',
)
const FIXTURE_COLLECTED = join(
  'scripts',
  'fixtures',
  'vitest-collection-gap',
  'cases',
  'collected.case.tsx',
)

const vitestInstalled = () => existsSync(join(ROOT, 'node_modules', 'vitest', 'vitest.mjs'))

test('a run that names a file its config does not collect is red', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(
    process.execPath,
    [GATE, '--config', FIXTURE_CONFIG, '--passWithNoTests', FIXTURE_MISSED],
    { cwd: ROOT, encoding: 'utf8' },
  )
  assert.equal(run.status, 1, run.stdout + run.stderr)
  assert.match(run.stdout, /named 1 file\(s\) that collected nothing/)
  assert.match(run.stdout, /missed\.case\.ts/)
})

test('the same run pointed at a file the config does collect is green', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(process.execPath, [GATE, '--config', FIXTURE_CONFIG, FIXTURE_COLLECTED], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.match(run.stdout, /suite: 1 of 1 files this config selects collected/)
})

/**
 * A package config, run from the repo root, which is how a lane reaches for one.
 *
 * `packages/core/vitest.config.ts` has no `root` of its own and an `include` of `tests/**\/*.test.ts`.
 * Run from the repo root with vitest's root left at the working directory, that include resolves to
 * the repo's `tests/` and the run collects a file the lane never meant while the package's own files
 * go untested. The package's `test` script is green because it runs from the package directory; the
 * wrapper has to do the same when it is handed the config from somewhere else.
 */
const CORE_CONFIG = join('packages', 'core', 'vitest.config.ts')
const CORE_ONE = join('packages', 'core', 'tests', 'accent-choice.test.ts')
const CORE_TWO = join('packages', 'core', 'tests', 'a11y-focus-order.test.ts')
const CORE_NOT_A_TEST = join('packages', 'core', 'tests', 'setup', 'i18n-catalogs.ts')

test('a package config run from the repo root runs in the package and collects its files', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(process.execPath, [GATE, '--config', CORE_CONFIG, CORE_ONE, CORE_TWO], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.match(run.stdout, /suite: 2 of 2 files this config selects collected/)
  assert.match(run.stdout, /accent-choice\.test\.ts/)
  assert.doesNotMatch(run.stdout, /collected nothing/)
})

test('a file the package config does not collect is named and the run is red', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(
    process.execPath,
    [GATE, '--config', CORE_CONFIG, '--passWithNoTests', CORE_NOT_A_TEST],
    { cwd: ROOT, encoding: 'utf8' },
  )
  assert.equal(run.status, 1, run.stdout + run.stderr)
  assert.match(run.stdout, /named 1 file\(s\) that collected nothing/)
  assert.match(run.stdout, /i18n-catalogs\.ts/)
})

/**
 * A config that selects no file at all. Nothing in it fails to collect and no name goes unreached,
 * so every rule above is satisfied by a run that observed nothing.
 */
const EMPTY_CONFIG = join('scripts', 'fixtures', 'vitest-empty-suite', 'vitest.config.mjs')
const EMPTY_DECLARED_CONFIG = join(
  'scripts',
  'fixtures',
  'vitest-empty-suite-declared',
  'vitest.config.mjs',
)

test('a config that selects no file at all is red, and names the config', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(process.execPath, [GATE, '--config', EMPTY_CONFIG], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(run.status, 1, run.stdout + run.stderr)
  assert.match(run.stdout, /matches no test file/)
  assert.match(run.stdout, /vitest-empty-suite\/vitest\.config\.mjs/)
})

test('a config that declares itself empty is green, and says why', (t) => {
  if (!vitestInstalled()) return t.skip('vitest is not installed in this tree')
  const run = spawnSync(process.execPath, [GATE, '--config', EMPTY_DECLARED_CONFIG], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.match(run.stdout, /declares no tests \(this fixture holds no case/)
})

test('a config declares itself empty in one line, and the reason is required', () => {
  assert.deepEqual(emptyDeclaration('export default {}\n'), { declared: false, reason: '' })
  assert.deepEqual(emptyDeclaration('// check-test-collection: no tests - types only\n'), {
    declared: true,
    reason: 'types only',
  })
  assert.deepEqual(emptyDeclaration('// check-test-collection: no tests: types only\n'), {
    declared: true,
    reason: 'types only',
  })
  // A declaration with no reason is not an opt-out: the reason is the record.
  assert.deepEqual(emptyDeclaration('// check-test-collection: no tests\n'), {
    declared: true,
    reason: '',
  })
})

test('an empty suite is red without a declaration, green with one, and red once it is stale', () => {
  const declared = { declared: true, reason: 'types only' }
  const none = { declared: false, reason: '' }
  assert.match(emptySuiteLine('packages/x/vitest.config.ts', none, 0), /matches no test file/)
  assert.match(emptySuiteLine('packages/x/vitest.config.ts', none, 0), /not a pass/)
  assert.match(
    emptySuiteLine('packages/x/vitest.config.ts', declared, 0),
    /declares no tests \(types only\), so this run was allowed to select nothing/,
  )
  assert.match(
    emptySuiteLine('packages/x/vitest.config.ts', declared, 3),
    /declaration is stale and needs removing/,
  )
  assert.match(
    emptySuiteLine('packages/x/vitest.config.ts', { declared: true, reason: '' }, 0),
    /without a reason/,
  )
})

/**
 * The run's directory and the paths it hands over, without a runner: the answer is a decision about
 * paths, and the cases above are what prove the decision reaches the runner.
 */
test('a package config makes the run happen in the package, and a named path stays that path', () => {
  const plan = runPlan(['--config', CORE_CONFIG, CORE_ONE], ROOT)
  assert.equal(plan.config, join(ROOT, 'packages', 'core', 'vitest.config.ts'))
  assert.equal(plan.runCwd, join(ROOT, 'packages', 'core'))
  assert.deepEqual(plan.filters, [CORE_ONE])
  assert.deepEqual(plan.runFilters, [join(ROOT, 'packages', 'core', 'tests', 'accent-choice.test.ts')])
})

test('a run that names no config happens where it was started', () => {
  const plan = runPlan(['--passWithNoTests'], ROOT)
  assert.equal(plan.config, null)
  assert.equal(plan.runCwd, ROOT)
  assert.deepEqual(plan.runFilters, [])
})

test('a filter that is not a path is passed through untouched', () => {
  const plan = runPlan(['--config', CORE_CONFIG, 'no-such-name'], ROOT)
  assert.deepEqual(plan.runFilters, ['no-such-name'])
})

test('the runner gets the config as an absolute path, and every flag keeps its value', () => {
  const argv = ['--config', CORE_CONFIG, '--testNamePattern', 'renders a list', CORE_TWO]
  assert.deepEqual(childArgs(argv, runPlan(argv, ROOT)), [
    '--config',
    join(ROOT, 'packages', 'core', 'vitest.config.ts'),
    '--testNamePattern',
    'renders a list',
    join(ROOT, 'packages', 'core', 'tests', 'a11y-focus-order.test.ts'),
  ])
})

test('a config written with an equals sign is rewritten the same way', () => {
  const argv = [`--config=${CORE_CONFIG}`]
  assert.deepEqual(childArgs(argv, runPlan(argv, ROOT)), [
    `--config=${join(ROOT, 'packages', 'core', 'vitest.config.ts')}`,
  ])
})

test('a root the caller names is resolved from where the caller stands', () => {
  const argv = ['--config', CORE_CONFIG, '--root', '.']
  const plan = runPlan(argv, ROOT)
  assert.equal(plan.root, ROOT)
  assert.deepEqual(childArgs(argv, plan), [
    '--config',
    join(ROOT, 'packages', 'core', 'vitest.config.ts'),
    '--root',
    ROOT,
  ])
})
