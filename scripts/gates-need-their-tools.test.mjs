// Run: node --test scripts/gates-need-their-tools.test.mjs
// A gate whose tool failed to run must not read as a gate with nothing to report. Each case breaks
// `git` (a shim that exits 128) and checks the gate says so instead of passing.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))

function brokenGitEnv() {
  const dir = mkdtempSync(join(tmpdir(), 'lh-nogit-'))
  writeFileSync(join(dir, 'git'), '#!/bin/sh\necho "fatal: simulated" >&2\nexit 128\n')
  chmodSync(join(dir, 'git'), 0o755)
  return { dir, env: { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}` } }
}

test('check:scripts reports an absolute-path check that could not list tracked files', async () => {
  const { dir, env } = brokenGitEnv()
  const saved = process.env.PATH
  process.env.PATH = env.PATH
  try {
    const { absolutePathConfigErrors } = await import('./check-package-scripts.mjs')
    const errors = absolutePathConfigErrors(scripts)
    assert.ok(errors.length > 0, 'a failed git ls-files read as no errors')
    assert.match(errors[0], /did not run/)
  } finally {
    process.env.PATH = saved
    rmSync(dir, { recursive: true })
  }
})

test('check:platform-mobile fails when git cannot list the tracked files', () => {
  const { dir, env } = brokenGitEnv()
  const run = spawnSync(process.execPath, [join(scripts, 'check-platform-mobile.mjs')], {
    env,
    encoding: 'utf8',
  })
  rmSync(dir, { recursive: true })
  assert.equal(run.status, 1, run.stdout + run.stderr)
  assert.match(run.stderr, /did not run/)
})

test('the shared depcruise cache has no key when git fails', () => {
  const { dir, env } = brokenGitEnv()
  const code = `import('${join(scripts, 'depcruise-shared.mjs').replace(/\\/g, '/')}').then((m) => { try { m.treeKey(); process.exit(0) } catch { process.exit(7) } })`
  const run = spawnSync(process.execPath, ['-e', code], { env, encoding: 'utf8', cwd: scripts })
  rmSync(dir, { recursive: true })
  assert.equal(
    run.status,
    7,
    'treeKey returned a key with git broken: a stale cache would be served',
  )
})

test('check:migration-collisions without a token reports the origin/main it could not read', () => {
  // The half that runs without a token reads origin/main through git. With git broken it must say
  // so and exit 2, not reach the "no collision with origin/main" line it prints after a comparison.
  const { dir, env: base } = brokenGitEnv()
  const env = { ...base }
  delete env.GITHUB_TOKEN
  const run = spawnSync(process.execPath, [join(scripts, 'check-migration-collisions.mjs')], {
    env,
    encoding: 'utf8',
  })
  rmSync(dir, { recursive: true })
  assert.equal(run.status, 2, run.stdout + run.stderr)
  assert.match(run.stderr, /origin\/main could not be read/)
  assert.doesNotMatch(run.stdout, /no collision with origin\/main/)
})
