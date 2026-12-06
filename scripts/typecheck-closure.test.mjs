/**
 * The closure typecheck is the small-box path, so the proof that matters is that it can go red: a
 * step wired into the runner that cannot fail is worse than an unwired tool, because the runner
 * then reports that it checked. These tests plant a real type error in a real file and demand the
 * compiler's own diagnostic, and they pin the way the step could go green without checking
 * anything - a base git cannot resolve.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = join(root, 'scripts', 'typecheck-closure.mjs')
const probe = join(root, 'packages', 'core', 'src', 'planted-closure-probe.ts')
const workerProbe = join(root, 'apps', 'worker', 'src', 'planted-closure-probe.ts')

const run = (args) =>
  spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })

test('a clean file typechecks green', () => {
  const result = run(['--group', 'packages/core/src/pages/freshness.ts'])
  assert.equal(result.status, 0, result.stdout + result.stderr)
})

test('a planted type error turns it red, with the compiler diagnostic and the line', () => {
  writeFileSync(probe, 'export const plantedTypeError: number = "not a number"\n')
  try {
    const result = run(['--group', 'packages/core/src/planted-closure-probe.ts'])
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}: ${result.stdout}`)
    assert.match(result.stdout + result.stderr, /error TS2322/)
    assert.match(result.stdout + result.stderr, /planted-closure-probe\.ts/)
  } finally {
    rmSync(probe, { force: true })
  }
})

test('a base git cannot resolve refuses instead of passing', () => {
  const result = run(['--changed', '--base', 'refs/heads/no-such-base-ref-for-this-test'])
  assert.equal(result.status, 2, result.stdout + result.stderr)
  assert.match(result.stderr, /could not diff against/)
})

/**
 * Every program used to extend apps/web's tsconfig, so a worker file was compiled against the web's
 * types: the room object needs Cloudflare's `D1Database`, which the web config does not carry, and
 * the gate went red on a file that was fine. The fix is that a program extends the config of the
 * package its file lives in. These two tests pin both halves: which config is used, and that the
 * worker config actually checks rather than only passing.
 */
test('a worker file is checked against the worker config, not the web one', () => {
  const result = run(['--group', 'apps/worker/tests/study-room-host-tools.test.ts'])
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /extends apps\/worker\/tsconfig\.json/)
})

test('a planted type error in a worker file turns it red, through the worker config', () => {
  writeFileSync(workerProbe, 'export const plantedTypeError: number = "not a number"\n')
  try {
    const result = run(['--group', 'apps/worker/src/planted-closure-probe.ts'])
    assert.equal(result.status, 1, `expected exit 1, got ${result.status}: ${result.stdout}`)
    assert.match(result.stdout, /extends apps\/worker\/tsconfig\.json/)
    assert.match(result.stdout + result.stderr, /error TS2322/)
    assert.match(result.stdout + result.stderr, /planted-closure-probe\.ts/)
  } finally {
    rmSync(workerProbe, { force: true })
  }
})
