/**
 * The runner that refuses a missing test path. The failure this exists for: `node --test` drops a
 * path that does not exist and exits 0, so a gate listing a deleted or not-yet-landed test file
 * reports green and runs less than it says.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { missingPaths } from './run-node-tests.mjs'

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
  const result = spawnSync(process.execPath, [runner, present, gone], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /listed test file\(s\) do not exist/)
  assert.match(result.stderr, new RegExp(gone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
})

test('runs the files it was given when they all exist', () => {
  const present = fixture(passing, 'present.test.mjs')
  const result = spawnSync(process.execPath, [runner, present], { encoding: 'utf8' })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /pass 1/)
})

test('a failing test still fails through the runner', () => {
  const bad = fixture(failing, 'failing.test.mjs')
  const result = spawnSync(process.execPath, [runner, bad], { encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /fail 1/)
})

test('an inherited NODE_TEST_CONTEXT cannot turn a failing test green', () => {
  // This is how the runner's own test suite would have masked a failure: the test runner sets
  // NODE_TEST_CONTEXT in the process that spawns the runner, and the runner passed it on.
  const bad = fixture(failing, 'failing.test.mjs')
  const result = spawnSync(process.execPath, [runner, bad], {
    encoding: 'utf8',
    env: { ...process.env, NODE_TEST_CONTEXT: 'child-v8' },
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /fail 1/)
})
