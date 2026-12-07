/**
 * The exemption in check-esbuild-parses, held to two things at once: it covers the planted fixtures
 * and it covers nothing else.
 *
 * The gate exists because a file nobody can build is a red branch waiting to happen, and the one
 * directory whose whole purpose is an unbuildable file is `scripts/fixtures/`. An exemption that grew
 * into a blanket ignore would turn the gate into decoration, so the last cases here prove that a file
 * which cannot be built anywhere else is still reported.
 */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { EXEMPT_DIR, isParseExempt, main, unbuildable } from './check-esbuild-parses.mjs'

/** A throwaway git repo with `files` (path -> source) staged, so `trackedFiles` sees them. */
function repoWith(files) {
  const dir = mkdtempSync(join(tmpdir(), 'parses-cli-'))
  execSync('git init -q', { cwd: dir })
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), source)
    execSync(`git add ${name}`, { cwd: dir })
  }
  return dir
}

test('the planted partition fixture is exempt', () => {
  assert.equal(EXEMPT_DIR, 'scripts/fixtures/')
  assert.equal(isParseExempt('scripts/fixtures/partition-tsc/syntax.ts'), true)
  assert.equal(isParseExempt('./scripts/fixtures/partition-tsc/syntax.ts'), true)
})

test('the exemption is that directory and not a name that looks like it', () => {
  for (const file of [
    'scripts/fixtures.ts',
    'scripts/lib/fixtures/broken.ts',
    'apps/web/scripts/fixtures/broken.ts',
    'apps/web/src/components/reading/LiteratureNoteBar.tsx',
    'packages/core/src/i18n/catalogs/lanes/a11y.ts',
  ]) {
    assert.equal(isParseExempt(file), false, file)
  }
})

test('the planted fixture is skipped rather than reported', async () => {
  assert.deepEqual(await unbuildable(['scripts/fixtures/partition-tsc/syntax.ts']), [])
})

test('a file that cannot be built outside the exemption is still reported', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'parses-'))
  const file = join(dir, 'broken.ts')
  writeFileSync(file, 'export const broken = {\n')
  const problems = await unbuildable([file])
  assert.equal(problems.length, 1)
  assert.equal(problems[0].file, file)
  assert.match(problems[0].text, /Expected identifier/)
})

test('a file that builds is not reported, so the check is not red on everything', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'parses-'))
  const file = join(dir, 'fine.ts')
  writeFileSync(file, 'export const fine = { ok: true }\n')
  assert.deepEqual(await unbuildable([file]), [])
})

test('the gate returns 1, and names the file, when a tracked file cannot be built', async () => {
  const dir = repoWith({ 'broken.ts': 'export const broken = {\n' })
  const lines = []
  const code = await main({
    argv: ['node', 'check-esbuild-parses.mjs'],
    cwd: dir,
    log: (l) => lines.push(l),
  })
  assert.equal(code, 1, lines.join('\n'))
  assert.ok(
    lines.some((l) => l.startsWith('CANNOT BUILD broken.ts')),
    lines.join('\n'),
  )
  assert.ok(
    lines.some((l) => l.includes('unbuildable=1')),
    lines.join('\n'),
  )
})

test('the gate returns 0 on a tree whose tracked files all build', async () => {
  const dir = repoWith({ 'fine.ts': 'export const fine = { ok: true }\n' })
  const lines = []
  const code = await main({
    argv: ['node', 'check-esbuild-parses.mjs'],
    cwd: dir,
    log: (l) => lines.push(l),
  })
  assert.equal(code, 0, lines.join('\n'))
  assert.ok(
    lines.some((l) => l.includes('unbuildable=0')),
    lines.join('\n'),
  )
})

test('an exempt file does not mask a second file that cannot be built', async () => {
  const dir = repoWith({
    'scripts/fixtures/partition-tsc/syntax.ts': 'export const broken = {\n',
    'apps/web/src/panel.tsx': 'export const panel = {\n',
  })
  const lines = []
  const code = await main({
    argv: ['node', 'check-esbuild-parses.mjs'],
    cwd: dir,
    log: (l) => lines.push(l),
  })
  assert.equal(code, 1, lines.join('\n'))
  const printed = lines.filter((l) => l.startsWith('CANNOT BUILD'))
  assert.equal(printed.length, 1, lines.join('\n'))
  assert.match(printed[0], /apps\/web\/src\/panel\.tsx/)
})

test('a file the sweep cannot read is a finding, not a skip', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'parses-'))
  const problems = await unbuildable(['does-not-exist.ts'], { cwd: dir })
  assert.equal(problems.length, 1)
  assert.match(problems[0].text, /cannot read/)
})
