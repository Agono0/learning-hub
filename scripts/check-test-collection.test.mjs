import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  collectionVerdict,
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
