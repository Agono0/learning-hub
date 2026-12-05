import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./check-duplicate-keys.mjs', import.meta.url))

function run(source) {
  const dir = mkdtempSync(join(tmpdir(), 'dupe-keys-'))
  try {
    mkdirSync(join(dir, 'apps'))
    mkdirSync(join(dir, 'packages'))
    writeFileSync(join(dir, 'apps', 'a.ts'), source)
    return spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('a duplicate key in an object literal fails the check', () => {
  const r = run("export const x = { a: 1, 'b': 2, a: 3 }\n")
  assert.equal(r.status, 1)
  assert.match(r.stdout, /a: lines 1 and 1/)
})

test('distinct keys pass', () => {
  const r = run('export const x = { a: 1, b: 2 }\n')
  assert.equal(r.status, 0)
})
