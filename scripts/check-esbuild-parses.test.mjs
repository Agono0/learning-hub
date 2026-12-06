/**
 * Controls for the one exemption in `check:parses` (#4520's partition fixture).
 *
 * A gate narrowed until it reports nothing is worse than a false positive, so this file holds both
 * directions in one place:
 *
 *   - the exempt path is exempt, and its reason is written;
 *   - a copy of that fixture at any other path is NOT exempt, which is what makes the exemption a
 *     path rather than a directory or basename hole;
 *   - an unbuildable file anywhere else is still reported by the scan;
 *   - the exempt fixture is still genuinely unbuildable, so the exemption fails loudly the day
 *     somebody makes that file parse instead of quietly allowing a real broken file one day.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  EXEMPT_UNBUILDABLE,
  isExemptUnbuildable,
  scan,
  selectFiles,
} from './check-esbuild-parses.mjs'

const FIXTURE = 'scripts/fixtures/partition-tsc/syntax.ts'

test('the partition fixture is exempt, by exact path, with a written reason', () => {
  assert.equal(isExemptUnbuildable(FIXTURE), true)
  const reason = EXEMPT_UNBUILDABLE.get(FIXTURE) ?? ''
  assert.ok(reason.length > 40, 'the exemption carries a reason a reviewer can read')
  assert.match(reason, /fixture/i)
})

test('a second copy of the fixture elsewhere is not exempt', () => {
  const copies = [
    'scripts/fixtures/partition-tsc/syntax-copy.ts',
    'scripts/fixtures/partition-tsc/syntax.ts.bak.ts',
    'apps/web/src/syntax.ts',
  ]
  const kept = selectFiles(copies.join('\n'))
  assert.deepEqual(kept, copies, 'only the exact path is dropped, so a copy still has to build')
})

test('an unbuildable file anywhere else is still reported', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'parses-control-'))
  try {
    const broken = join(dir, 'broken.ts')
    writeFileSync(broken, 'export const broken = {\n')
    const problems = await scan([broken])
    assert.equal(problems.length, 1, 'a truncated object literal is still a failure')
    assert.equal(problems[0].file, broken)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a buildable file reports nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'parses-control-'))
  try {
    const fine = join(dir, 'fine.tsx')
    writeFileSync(fine, 'export const Fine = () => null\n')
    assert.deepEqual(await scan([fine]), [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the exempt fixture is still unbuildable, so the exemption cannot go stale', async () => {
  const problems = await scan([FIXTURE])
  assert.equal(
    problems.length,
    1,
    'if this fails the fixture now builds: delete its exemption instead of leaving a dead allowance',
  )
})
