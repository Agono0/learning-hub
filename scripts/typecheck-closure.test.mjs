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
