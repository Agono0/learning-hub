// Run: node --test scripts/check-duplicate-keys.test.mjs
// The gate scans apps/ and packages/ under its working directory, so each case runs it in a scratch tree.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-duplicate-keys.mjs')

function run(source) {
  const cwd = mkdtempSync(join(tmpdir(), 'lh-dupe-'))
  mkdirSync(join(cwd, 'apps/web/src'), { recursive: true })
  mkdirSync(join(cwd, 'packages'), { recursive: true })
  writeFileSync(join(cwd, 'apps/web/src/x.ts'), source)
  const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' })
  rmSync(cwd, { recursive: true })
  return { status: result.status, out: result.stdout + result.stderr }
}

test('an object literal with unique keys passes (the control)', () => {
  assert.equal(run('export const a = { x: 1, y: 2 }\n').status, 0)
})

test('an object literal with a repeated key exits non-zero and names it', () => {
  const { status, out } = run('export const a = { x: 1, x: 2 }\n')
  assert.notEqual(status, 0, `printed a duplicate and exited 0:\n${out}`)
  assert.match(out, /x: lines 1 and 1/)
})
