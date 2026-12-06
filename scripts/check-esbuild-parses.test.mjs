/**
 * The exemption in check-esbuild-parses, held to two things at once: it covers the planted fixtures
 * and it covers nothing else.
 *
 * The gate exists because a file nobody can build is a red branch waiting to happen, and the one
 * directory whose whole purpose is an unbuildable file is `scripts/fixtures/` - the partition
 * typecheck plants a file per outcome there. An exemption that grew into a blanket ignore would turn
 * the gate into decoration, so the second half of this file proves that a file which cannot be built
 * anywhere else is still reported.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { EXEMPT_DIR, isParseExempt, unbuildable } from './check-esbuild-parses.mjs'

const BROKEN = 'export const broken = {\n'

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
  writeFileSync(file, BROKEN)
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
