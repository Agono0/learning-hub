// Run: node --test scripts/check-duplicate-keys.test.mjs
// The gate scans apps/, packages/ and scripts/ under its working directory, so each case runs it in
// a scratch tree.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-duplicate-keys.mjs')

function run(source, extra = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'lh-dupe-'))
  mkdirSync(join(cwd, 'apps/web/src'), { recursive: true })
  mkdirSync(join(cwd, 'packages'), { recursive: true })
  writeFileSync(join(cwd, 'apps/web/src/x.ts'), source)
  for (const [path, text] of Object.entries(extra)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true })
    writeFileSync(join(cwd, path), text)
  }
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

test('a checkout with no scripts/ directory is not a finding', () => {
  // The two cases above build only apps/ and packages/. A root that is not there holds no duplicate,
  // and the gate must not fail on the directory it could not read.
  const { status, out } = run('export const a = { x: 1 }\n')
  assert.equal(status, 0, `failed on a missing root:\n${out}`)
})

test("a duplicate in the runner's own lists is found", () => {
  const { status, out } = run('export const a = { x: 1 }\n', {
    'scripts/run-checks.mjs':
      "export const NOT_IN_RUNNER = {\n  'check:a': 'reason one',\n  'check:a': 'reason two',\n}\n",
  })
  assert.notEqual(status, 0, `missed a duplicate in scripts/:\n${out}`)
  assert.match(out, /scripts\/run-checks\.mjs/)
  assert.match(out, /check:a: lines 2 and 3/)
})

test('scripts/fixtures is not walked', () => {
  // eslint.config.mjs ignores this directory because the files in it are deliberately broken; a
  // duplicate inside a fixture is the fixture, not the tree.
  const { status, out } = run('export const a = { x: 1 }\n', {
    'scripts/fixtures/broken.mjs': 'export const a = { x: 1, x: 2 }\n',
  })
  assert.equal(status, 0, `reported a fixture as a finding:\n${out}`)
})
