// Run: tsx --test scripts/check-touch-targets.test.mjs (the rules it imports are TypeScript)
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scan, slack } from './check-touch-targets.mjs'

test('a file below its baseline is slack and a file at it is not', () => {
  assert.deepEqual(slack({ 'a.tsx': 2, 'b.tsx': 1 }, { 'a.tsx': 2, 'b.tsx': 3 }), [
    'b.tsx: baseline 3, now 1',
  ])
})

test('a baselined file with no small control left is slack', () => {
  assert.deepEqual(slack({}, { 'gone.tsx': 1 }), ['gone.tsx: baseline 1, now 0'])
})

test('scan finds the small control and leaves the 44px one alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-'))
  writeFileSync(
    join(dir, 'small.tsx'),
    'export const A = () => <button className="h-6 w-6">x</button>\n',
  )
  writeFileSync(
    join(dir, 'big.tsx'),
    'export const B = () => <button className="h-11 w-11">x</button>\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found).map((path) => path.split('/').pop()),
    ['small.tsx'],
  )
})
