/**
 * The runner that refuses a missing test path and a run that is short of the floor.
 *
 * The three behaviours it exists for, all measured on this repo:
 *   - `node --test` drops a path that does not exist when other paths are real, and exits 0;
 *   - a test file that contains no tests reports one passing test and exits 0;
 *   - so neither the presence of the paths nor the exit code is a gate on its own.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MIN_PASS, childEnv, missingPaths, passCount, takeMinPass } from './run-node-tests.mjs'

const runner = fileURLToPath(new URL('./run-node-tests.mjs', import.meta.url))

const passing = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\ntest('passes', () => assert.equal(1, 1))\n"
const failing = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\ntest('fails', () => assert.equal(1, 2))\n"

function fixture(source, name) {
  const dir = mkdtempSync(join(tmpdir(), 'run-node-tests-'))
  const path = join(dir, name)
  writeFileSync(path, source)
  return path
}

test('missingPaths names what is not there and nothing else', () => {
  const present = fixture(passing, 'present.test.mjs')
  const gone = join(present, '..', 'gone.test.mjs')
  assert.deepEqual(missingPaths([present]), [])
  assert.deepEqual(missingPaths([present, gone]), [gone])
})

test('fails, naming the path, instead of passing a list with a missing file in it', () => {
  const present = fixture(passing, 'present.test.mjs')
  const gone = join(present, '..', 'gone.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '0', present, gone], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /listed test file\(s\) do not exist/)
  assert.match(result.stderr, new RegExp(gone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
})

test('runs the files it was given when they all exist', () => {
  const present = fixture(passing, 'present.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '1', present], { encoding: 'utf8' })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /pass 1/)
  assert.match(result.stdout, /run-node-tests: 1 passed, floor 1/)
})

test('a failing test still fails through the runner', () => {
  const bad = fixture(failing, 'failing.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '0', bad], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /fail 1/)
})

test('an inherited NODE_TEST_CONTEXT cannot turn a failing test green', () => {
  // This is how the runner's own test suite would have masked a failure: the test runner sets
  // NODE_TEST_CONTEXT in the process that spawns the runner, and the runner passed it on.
  const bad = fixture(failing, 'failing.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '0', bad], {
    encoding: 'utf8',
    env: { ...process.env, NODE_TEST_CONTEXT: 'child-v8' },
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /fail 1/)
})

test('node --test still ignores a missing path beside real ones, which is why the wrapper exists', () => {
  const present = fixture(passing, 'present.test.mjs')
  const gone = join(present, '..', 'gone.test.mjs')
  // Clean env: in a nested test context node refuses to run files at all, which is a different
  // behaviour from the one being measured here.
  const result = spawnSync(process.execPath, ['--test', present, gone], {
    encoding: 'utf8',
    env: childEnv(process.env),
  })
  assert.equal(result.status, 0, 'if this ever fails, node changed and the wrapper can be reconsidered')
  assert.equal(passCount(result.stdout), 1)
})

test('a file that lost its tests is caught by the floor, not by the exit code', () => {
  const present = fixture(passing, 'present.test.mjs')
  const emptied = fixture('', 'emptied.test.mjs')
  // Bare node --test: the emptied file counts itself as one pass, so this is green.
  const bare = spawnSync(process.execPath, ['--test', present, emptied], {
    encoding: 'utf8',
    env: childEnv(process.env),
  })
  assert.equal(bare.status, 0)
  assert.equal(passCount(bare.stdout), 2)
  // Through the runner with a floor above what the run produced: red, and the count is why.
  const result = spawnSync(process.execPath, [runner, '--min-pass', '3', present, emptied], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /2 test\(s\) passed, below the floor of 3/)
})

test('a run short of the floor fails, naming the shortfall', () => {
  const present = fixture(passing, 'present.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '5', present], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /1 test\(s\) passed, below the floor of 5/)
})

test('no environment variable lowers the floor', () => {
  const present = fixture(passing, 'present.test.mjs')
  const result = spawnSync(process.execPath, [runner, '--min-pass', '5', present], {
    encoding: 'utf8',
    env: {
      ...process.env,
      RUN_NODE_TESTS_MIN_PASS: '0',
      LH_MIN_PASS: '0',
      MIN_PASS: '0',
      LH_ALLOW_ANY_IDENTITY: '1',
    },
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /below the floor of 5/)
})

test('passCount reads both reporters and takes the summary, not a subtest', () => {
  assert.equal(passCount('\u2139 tests 73\n\u2139 pass 73\n\u2139 fail 0\n'), 73)
  assert.equal(passCount('# tests 55\n# pass 55\n# fail 0\n'), 55)
  assert.equal(passCount('not a test run'), null)
  assert.equal(passCount(''), null)
})

test('takeMinPass defaults to the recorded floor and refuses a value that is not a count', () => {
  assert.deepEqual(takeMinPass(['a.test.mjs']), { minPass: MIN_PASS, paths: ['a.test.mjs'] })
  assert.deepEqual(takeMinPass(['--min-pass', '5', 'a.test.mjs']), { minPass: 5, paths: ['a.test.mjs'] })
  assert.equal(takeMinPass(['--min-pass', 'lots', 'a.test.mjs']).minPass, null)
})

test('the recorded floor is not zero and is a whole number', () => {
  assert.ok(Number.isInteger(MIN_PASS) && MIN_PASS > 0)
})
