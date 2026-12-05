import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { staleFiles, staleCounts } from './lib/baseline-slack.mjs'

test('staleFiles lists baseline rows with no finding left', () => {
  assert.deepEqual(staleFiles(['a.tsx', 'b.tsx'], ['b.tsx', 'c.tsx']), ['a.tsx'])
  assert.deepEqual(staleFiles([], ['c.tsx']), [])
  assert.deepEqual(staleFiles(['a.tsx'], ['a.tsx']), [])
})

test('staleCounts lists rows above the real count and a missing file counts as 0', () => {
  assert.deepEqual(staleCounts({ 'a.tsx': 1 }, { 'a.tsx': 3, 'b.tsx': 1 }), [
    { file: 'a.tsx', now: 1, was: 3 },
    { file: 'b.tsx', now: 0, was: 1 },
  ])
  assert.deepEqual(staleCounts({ 'a.tsx': 2 }, { 'a.tsx': 2 }), [])
  // Growth is the ratchet's other half and is not slack.
  assert.deepEqual(staleCounts({ 'a.tsx': 5 }, { 'a.tsx': 2 }), [])
})

// The motion gate end to end: it reads its baseline from scripts/, so run a copy in a temp tree.
test('check-motion-adoption --strict exits 1 on a stale baseline row and 0 on a clean one', () => {
  const here = dirname(fileURLToPath(import.meta.url))
  const root = mkdtempSync(join(tmpdir(), 'motion-slack-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'apps/web/app'), { recursive: true })
  mkdirSync(join(root, 'apps/web/src'), { recursive: true })
  mkdirSync(join(root, 'scripts/lib'), { recursive: true })
  cpSync(join(here, 'lib/baseline-slack.mjs'), join(root, 'scripts/lib/baseline-slack.mjs'))
  cpSync(join(here, 'check-motion-adoption.mjs'), join(root, 'scripts/check-motion-adoption.mjs'))
  writeFileSync(join(root, 'apps/web/src/ok.ts'), 'export const x = 1\n')
  const run = (files) => {
    writeFileSync(join(root, 'scripts/motion-baseline.json'), JSON.stringify({ files }))
    return spawnSync('node', [join(root, 'scripts/check-motion-adoption.mjs'), '--strict'], {
      encoding: 'utf8',
    })
  }
  assert.equal(run([]).status, 0)
  const stale = run(['apps/web/src/ok.ts'])
  assert.equal(stale.status, 1)
  assert.match(stale.stdout, /stale baseline row/)
})
