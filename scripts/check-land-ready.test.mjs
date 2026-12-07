/**
 * land-ready has to tell "this tree is wrong" apart from "this check could not run", and treat the
 * second as a refusal. It did not always: a generator that died on a missing module read as a
 * generator that found nothing, and a landing went to main behind it.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, cpSync, symlinkSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

/** A throwaway repo with land-ready in it, one planted generator, and a one-file change. */
function plantedRepo(generatorSource) {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  // The runner imports its own helpers; a planted repo without them dies before checking anything.
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  // It also refuses before checking anything when typescript is absent, so borrow the real one.
  try {
    symlinkSync(join(here, '..', 'node_modules'), join(root, 'node_modules'), 'dir')
  } catch {
    // A box without node_modules will fail these tests loudly on the typescript message instead.
  }
  writeFileSync(join(root, 'scripts/gen-lane-catalogs.mjs'), generatorSource)
  writeFileSync(join(root, 'apps/web/example.ts'), 'export const a = 1\n')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  git('add', '-A')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD').trim()
  writeFileSync(join(root, 'apps/web/example.ts'), 'export const a = 2\n')
  git('add', '-A')
  git('commit', '-qm', 'change')
  return { root, base }
}

function landReady({ root, base }) {
  const result = spawnSync(
    process.execPath,
    [join(root, 'scripts', 'check-land-ready.mjs'), '--root', root, '--base', base],
    { cwd: root, encoding: 'utf8' },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

test('a generator that cannot start is a refusal, and the reason is in the output', () => {
  const repo = plantedRepo("import absent from './this-module-does-not-exist.mjs'\n")
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0, 'land-ready must refuse a check that could not run')
  assert.match(output, /lane catalogs:/, 'the failing generator is named')
  assert.match(output, /ERR_MODULE_NOT_FOUND|Cannot find (module|package)/, 'the reason is quoted, not swallowed')
})

test('a generator that runs and reports a problem is a refusal too', () => {
  const repo = plantedRepo("console.log('lane catalogs are stale')\nprocess.exit(1)\n")
  const { status, output } = landReady(repo)
  assert.notEqual(status, 0)
  assert.match(output, /lane catalogs: lane catalogs are stale/)
})

test('a generator that is current does not fail that step', () => {
  const repo = plantedRepo("console.log('every lane catalog is current')\nprocess.exit(0)\n")
  const { output } = landReady(repo)
  assert.doesNotMatch(output, /lane catalogs:/, 'a passing generator is not reported as a failure')
})

test('a branch behind the base is judged on its own commits, not on the base\'s', () => {
  const root = mkdtempSync(join(tmpdir(), 'land-ready-fork-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'apps/web'), { recursive: true })
  copyFileSync(join(here, 'check-land-ready.mjs'), join(root, 'scripts/check-land-ready.mjs'))
  cpSync(join(here, 'lib'), join(root, 'scripts/lib'), { recursive: true })
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'test')
  writeFileSync(join(root, 'apps/web/mine.ts'), 'export const a = 1\n')
  writeFileSync(join(root, 'apps/web/theirs.ts'), 'export const b = 1\n')
  git('add', '-A')
  git('commit', '-qm', 'branch point')
  git('branch', '-M', 'work')

  // main moves on, editing a file this branch never opens
  git('checkout', '-qb', 'main')
  writeFileSync(join(root, 'apps/web/theirs.ts'), 'export const b = 2\nexport const c = 3\n')
  git('add', '-A')
  git('commit', '-qm', 'main edits its own file')

  // the branch edits its own file, without merging main in
  git('checkout', '-q', 'work')
  writeFileSync(join(root, 'apps/web/mine.ts'), 'export const a = 2\n')
  git('add', '-A')
  git('commit', '-qm', 'the branch change')

  const result = spawnSync(
    process.execPath,
    [join(root, 'scripts', 'check-land-ready.mjs'), '--root', root, '--base', 'main', '--touched-only'],
    { cwd: root, encoding: 'utf8' },
  )
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  assert.equal(result.status, 0, output)
  assert.match(output, /apps\/web\/mine\.ts/, 'the branch\'s own change is in the touched list')
  assert.doesNotMatch(
    output,
    /apps\/web\/theirs\.ts/,
    'a file only main touched is not this landing\'s work, so it must not be checked',
  )
})
