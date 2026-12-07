/**
 * A generator that cannot compare anything must say so with exit 2, not throw.
 *
 * Both generators used to `throw new Error('no surface manifests found')` / `('no lane files found')`
 * when their input scan came back empty. That exits 1 with a stack, and land-ready - which now reads
 * exit 2 as "could not run, not a verdict on the tree" and any other non-zero as "findings" - could
 * only tell the difference by the shape of the output. The generator knows which one it is, so it
 * says it.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

function scratch() {
  const root = mkdtempSync(join(tmpdir(), 'lh-gen-'))
  mkdirSync(join(root, 'packages/core/src/i18n/catalogs'), { recursive: true })
  return root
}

function run(script, root) {
  const result = spawnSync(process.execPath, [join(here, script), '--check'], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
    cwd: join(here, '..'),
  })
  return { status: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('gen-surface-catalogs: no manifests is could-not-run, not a finding', () => {
  const root = scratch()
  const { status, out } = run('gen-surface-catalogs.mjs', root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, `an empty scan must exit 2:\n${out}`)
  assert.match(out, /nothing was compared/, out)
  assert.doesNotMatch(out, /^\s+at\s/m, `a stack is not a message:\n${out}`)
})

test('gen-lane-catalogs: an unreadable lane directory is could-not-run', () => {
  const root = scratch()
  const { status, out } = run('gen-lane-catalogs.mjs', root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, `a missing lane directory must exit 2:\n${out}`)
  assert.match(out, /could not be read|no lane files/, out)
  assert.match(out, /nothing was compared/, out)
})

test('gen-lane-catalogs: an empty lane directory is could-not-run, not "current"', () => {
  const root = scratch()
  mkdirSync(join(root, 'packages/core/src/i18n/catalogs/lanes'), { recursive: true })
  writeFileSync(join(root, 'packages/core/src/i18n/catalogs/lanes/index.ts'), 'export {}\n')
  const { status, out } = run('gen-lane-catalogs.mjs', root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, `an empty scan must exit 2 rather than report "current":\n${out}`)
  assert.match(out, /no lane files/, out)
})

test('gen-lane-catalogs: the real tree still passes its check', () => {
  const result = spawnSync(process.execPath, [join(here, 'gen-lane-catalogs.mjs'), '--check'], {
    encoding: 'utf8',
    cwd: join(here, '..'),
  })
  assert.equal(result.status, 0, `${result.stdout ?? ''}${result.stderr ?? ''}`)
})
