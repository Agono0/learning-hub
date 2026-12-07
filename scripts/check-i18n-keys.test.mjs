// Run: node --test scripts/check-i18n-keys.test.mjs
//
// A gate that prints a finding and exits 0 is a report, not a gate. This proves both directions
// against a scratch tree (LH_GATE_ROOT): a clean tree passes, so the pass means something, and a
// key the catalog does not hold, handed to a translate call, exits non-zero.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-i18n-keys-'))
  for (const dir of ['apps/web/src', 'packages/core/src'])
    mkdirSync(join(root, dir), { recursive: true })
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root) {
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', join(scripts, 'check-i18n-keys.mjs'), '--strict'],
    { env: { ...process.env, LH_GATE_ROOT: root }, encoding: 'utf8', cwd: join(scripts, '..') },
  )
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

test('a tree with no key-shaped literal at a translate call passes', () => {
  const root = scratch({ 'apps/web/src/Ok.ts': 'export const a = 1\n' })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('a key the catalog does not hold, handed to a translate call, exits non-zero', () => {
  const root = scratch({
    'apps/web/src/Bad.ts':
      "export const a = (t: (k: string) => string) => t('l9.verify.missing-key-here')\n",
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `the gate printed a missing key and exited 0:\n${out}`)
  assert.match(out, /l9\.verify\.missing-key-here/)
})
