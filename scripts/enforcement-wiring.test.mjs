/**
 * `--check` is the only way to ask this generator whether the file it owns is current without
 * writing it, and it has to be exact: a check that reports drift for formatting is a check nobody
 * keeps green.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, symlinkSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = dirname(here)

function plantedRepo(generatedText) {
  const repo = mkdtempSync(join(tmpdir(), 'enforcement-wiring-'))
  mkdirSync(join(repo, 'scripts'), { recursive: true })
  mkdirSync(join(repo, 'packages/core/src/admin'), { recursive: true })
  copyFileSync(join(here, 'enforcement-wiring.mjs'), join(repo, 'scripts/enforcement-wiring.mjs'))
  // The generator formats through prettier, so a planted repo borrows the real node_modules.
  try {
    symlinkSync(join(root, 'node_modules'), join(repo, 'node_modules'), 'dir')
  } catch {
    // Without it the run fails loudly on the import instead of passing quietly.
  }
  writeFileSync(
    join(repo, 'packages/core/src/admin/enforcement-wiring.generated.ts'),
    generatedText,
  )
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  git('add', '-A')
  git('commit', '-qm', 'planted')
  return repo
}

function runCheck(repo, args = ['--check']) {
  const result = spawnSync(
    process.execPath,
    [join(repo, 'scripts/enforcement-wiring.mjs'), ...args],
    {
      cwd: repo,
      encoding: 'utf8',
    },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('the checked-in generated file is current', () => {
  const result = spawnSync(process.execPath, [join(here, 'enforcement-wiring.mjs'), '--check'], {
    cwd: root,
    encoding: 'utf8',
  })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  assert.equal(result.status, 0, output)
  assert.match(output, /enforcement wiring: current/)
})

test('a stale generated file is a refusal that names the file', () => {
  const repo = plantedRepo('export const ENFORCEMENT_WIRING = []\n')
  const { status, output } = runCheck(repo)
  assert.equal(status, 1, output)
  assert.match(output, /stale - packages\/core\/src\/admin\/enforcement-wiring\.generated\.ts/)
})

test('--check writes nothing', () => {
  const repo = plantedRepo('export const ENFORCEMENT_WIRING = []\n')
  const before = execFileSync('git', ['status', '--porcelain'], { cwd: repo, encoding: 'utf8' })
  runCheck(repo)
  const after = execFileSync('git', ['status', '--porcelain'], { cwd: repo, encoding: 'utf8' })
  assert.equal(after, before, 'a check that writes is a write with a check label on it')
})

test('an unknown flag is refused rather than ignored', () => {
  const repo = plantedRepo('export const ENFORCEMENT_WIRING = []\n')
  const { status, output } = runCheck(repo, ['--chek'])
  assert.equal(status, 2, output)
  assert.match(output, /unknown flag --chek/)
})

test('--check and --write together are refused', () => {
  const repo = plantedRepo('export const ENFORCEMENT_WIRING = []\n')
  const { status, output } = runCheck(repo, ['--check', '--write'])
  assert.equal(status, 2, output)
  assert.match(output, /different jobs/)
})
