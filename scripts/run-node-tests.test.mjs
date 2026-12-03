/**
 * The gate that checks a list is not itself a phantom.
 *
 * `scripts/run-node-tests.mjs` exists because `node --test` exits 0 when one of its paths is missing
 * and reports one passing test for a file with no tests. These cases prove the runner closes both
 * holes, that a real run still passes, and that the floor cannot be lowered from the environment.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { missingPaths, parseTap, takeArgs, verdict } from './run-node-tests.mjs'

const RUNNER = new URL('./run-node-tests.mjs', import.meta.url).pathname

function fixtureDir() {
  return mkdtempSync(join(tmpdir(), 'run-node-tests-'))
}

/** A test file with `count` trivial passing tests. */
function realTestFile(dir, name, count) {
  const path = join(dir, name)
  const body = Array.from({ length: count }, (_, i) => `test('case ${i}', () => {})`).join('\n')
  writeFileSync(path, `import { test } from 'node:test'\n${body}\n`)
  return path
}

/** A test file with no tests at all: node counts the file itself as one pass. */
function emptiedTestFile(dir, name) {
  const path = join(dir, name)
  writeFileSync(path, '')
  return path
}

test('missingPaths names the listed paths that are not on disk', () => {
  assert.deepEqual(
    missingPaths(['/tmp/definitely-here', '/tmp/nope-xyz'], (p) => p !== '/tmp/nope-xyz'),
    ['/tmp/nope-xyz'],
  )
})

test('parseTap reads the counts, and NaN when a line is absent', () => {
  assert.deepEqual(parseTap('# tests 3\n# pass 3\n# fail 0\n'), { pass: 3, fail: 0 })
  assert.ok(Number.isNaN(parseTap('no summary here').pass))
  assert.ok(Number.isNaN(parseTap('# pass 3\n').fail))
})

test('verdict fails a missing path, a low count, a failure and an unmeasured run, and passes a real one', () => {
  assert.equal(verdict({ missing: ['x'], minPass: 1 }).ok, false)
  assert.equal(verdict({ pass: 2, fail: 0, minPass: 5 }).ok, false)
  assert.equal(verdict({ pass: 5, fail: 1, minPass: 5 }).ok, false)
  assert.equal(verdict({ pass: NaN, fail: NaN, minPass: 1 }).ok, false)
  assert.match(verdict({ pass: NaN, fail: NaN, minPass: 1 }).message, /nothing was measured/)
  assert.equal(verdict({ pass: 5, fail: 0, minPass: 5 }).ok, true)
})

test('takeArgs requires the floor: no default, and no environment variable is consulted', () => {
  assert.equal(takeArgs(['a.test.mjs']).minPass, null)
  assert.deepEqual(takeArgs(['--min-pass', '7', 'a.test.mjs']), {
    paths: ['a.test.mjs'],
    minPass: 7,
  })
  assert.equal(takeArgs(['--min-pass', 'lots', 'a.test.mjs']).minPass, null)
})

test('a listed path that does not exist fails the run, where node --test alone would pass it', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 1)
  const gone = join(dir, 'gone.test.mjs')

  // The behaviour being closed: node itself exits 0 with one real file and one missing path.
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  const bare = spawnSync(process.execPath, ['--test', real, gone], { env })
  assert.equal(bare.status, 0)

  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '1', real, gone], {
    encoding: 'utf8',
  })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /listed test file\(s\) do not exist/)
})

test('a pass count under the floor fails the run', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 2)
  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '9', real], { encoding: 'utf8' })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /under the floor of 9/)
})

test('a real run at or above the floor passes, and prints the manifest and the floor', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 2)
  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '2', real], { encoding: 'utf8' })
  assert.equal(run.status, 0)
  assert.match(run.stdout, /2 tests passed, floor 2/)
  assert.match(run.stdout, /run-node-tests: 1 file\(s\), floor 2/)
  assert.match(run.stdout, new RegExp(real.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
})

test('an emptied file is caught by the floor, not by the exit code', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 1)
  const emptied = emptiedTestFile(dir, 'emptied.test.mjs')

  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  const bare = spawnSync(process.execPath, ['--test', real, emptied], { env, encoding: 'utf8' })
  assert.equal(bare.status, 0, 'node counts the empty file as one pass, which is the phantom')

  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '3', real, emptied], {
    encoding: 'utf8',
  })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /under the floor of 3/)
})

test('a NODE_TEST_CONTEXT inherited from the parent test run cannot hide the summary', () => {
  // The bug this runner was first written with: the parent test runner exports NODE_TEST_CONTEXT,
  // the child then speaks the serialized protocol instead of TAP, and the pass count is unreadable
  // on a healthy run. Stripping it for the child is what makes the summary readable here.
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 2)
  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '2', real], {
    encoding: 'utf8',
    env: { ...process.env, NODE_TEST_CONTEXT: 'child-v8' },
  })
  assert.equal(run.status, 0)
  assert.match(run.stdout, /2 tests passed, floor 2/)
})

test('no environment variable lowers the floor', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 1)
  const run = spawnSync(process.execPath, [RUNNER, '--min-pass', '5', real], {
    encoding: 'utf8',
    env: {
      ...process.env,
      RUN_NODE_TESTS_MIN_PASS: '0',
      LH_MIN_PASS: '0',
      MIN_PASS: '0',
      LH_ALLOW_ANY_IDENTITY: '1',
    },
  })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /under the floor of 5/)
})

test('no --min-pass is a usage error, not a run with an assumed floor', () => {
  const dir = fixtureDir()
  const real = realTestFile(dir, 'real.test.mjs', 1)
  const run = spawnSync(process.execPath, [RUNNER, real], { encoding: 'utf8' })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /--min-pass <n> is required/)
})
