/**
 * The gate decides which path it is on from the memory it can see, so the decision has to be
 * testable without a particular machine, and it has to be printed: a green that quietly skipped the
 * whole-program typecheck would be the same lie as a check that reports success on an empty set.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

import { FULL_STEPS, SMALL_BOX_STEPS, WHOLE_PROGRAM_BYTES, plan } from './check.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = join(root, 'scripts', 'check.mjs')

const run = (args, env = {}) =>
  spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })

const SMALL = String(Math.round(1.9 * 1024 ** 3))

test('a box that cannot hold the program takes the small-box path, and says which step carries it', () => {
  const chosen = plan(1.9 * 1024 ** 3)
  assert.equal(chosen.path, 'small-box')
  assert.deepEqual(chosen.steps, SMALL_BOX_STEPS)
  assert.ok(
    !chosen.steps.includes('typecheck'),
    'the whole-program typecheck is the thing it skips',
  )
  assert.match(chosen.line, /small-box path/)
  assert.match(chosen.line, /1\.9 GB available/)
  assert.match(chosen.line, /check:members carries typecheck:changed/)
})

test('a box that can hold the program runs the whole-program typecheck first', () => {
  const chosen = plan(16 * 1024 ** 3)
  assert.equal(chosen.path, 'whole-program')
  assert.deepEqual(chosen.steps, FULL_STEPS)
  assert.equal(chosen.steps[0], 'typecheck')
})

test('the threshold is the measured need, not a round number above it', () => {
  assert.equal(plan(WHOLE_PROGRAM_BYTES - 1).path, 'small-box')
  assert.equal(plan(WHOLE_PROGRAM_BYTES).path, 'whole-program')
})

test('the decision is printed, with the number it was made on', () => {
  const result = run(['--dry-run'], { CHECK_MEMORY_BYTES: SMALL })
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /check: small-box path \(1\.9 GB available/)
  assert.match(
    result.stdout,
    /check: 4 step\(s\) through (bun|npm) run: lint, check:members, test:dom, test/,
  )
})

test('a step that fails stops the gate and is named', () => {
  const result = run(['--steps', 'no-such-npm-script'], { CHECK_MEMORY_BYTES: SMALL })
  assert.notEqual(result.status, 0)
  assert.match(result.stdout + result.stderr, /check: no-such-npm-script failed/)
})
