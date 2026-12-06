import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { countPhysical, regressions, summaryLine, totals } from './check-logical-direction.mjs'

test('flags a file above its baseline and a new file', () => {
  const bad = regressions({ 'a.tsx': 3, 'b.tsx': 1, 'c.tsx': 2 }, { 'a.tsx': 3, 'b.tsx': 0 })
  assert.deepEqual(
    bad.map((b) => b.file),
    ['b.tsx', 'c.tsx'],
  )
})

test('passes when counts fall', () => {
  assert.deepEqual(regressions({ 'a.tsx': 1 }, { 'a.tsx': 4 }), [])
})

test('totals keep what is found and what is allowed apart', () => {
  assert.deepEqual(totals({ 'a.tsx': 3, 'b.tsx': 2 }, { 'a.tsx': 4 }), { found: 5, allowed: 4 })
})

test('the summary line names both numbers for a clean tree and for a red one', () => {
  const baseline = { 'a.tsx': 3, 'b.tsx': 2 }
  const clean = summaryLine({ 'a.tsx': 3, 'b.tsx': 1 }, baseline, true)
  assert.match(
    clean,
    /^direction: ok: found 4 physical utilities now in 2 files; the baseline allows 5 in 2 files$/,
  )
  const red = summaryLine({ 'a.tsx': 3, 'b.tsx': 2, 'c.tsx': 2 }, baseline, false)
  assert.match(
    red,
    /^direction: FAIL: found 7 physical utilities now in 3 files; the baseline allows 5 in 2 files$/,
  )
})

function countIn(source) {
  const dir = mkdtempSync(join(tmpdir(), 'dir-'))
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, 'src', 'a.tsx'), source)
  return Object.values(countPhysical(dir)).reduce((a, b) => a + b, 0)
}

test('the names of the two reading directions are not physical utilities', () => {
  assert.equal(countIn("const a = 'mirrored for right-to-left reading'"), 0)
  assert.equal(countIn("const a = 'Text runs left-to-right here'"), 0)
  assert.equal(countIn("const a = 'right-to-left, then left-to-right.'"), 0)
})

test('a real utility, and a token that only starts like the direction names, still count', () => {
  assert.equal(countIn('<div className="right-0 ml-2 text-left" />'), 3)
  assert.equal(countIn('<div className="left-to" />'), 1)
  assert.equal(countIn('<div className="right-to-left-x" />'), 1)
  assert.equal(countIn('<div className="left-1/2 right-to-left" />'), 1)
})

test('a catalog key that ends in a direction word is not a physical utility', () => {
  // 'collab.search.export.left-out' was counted as `left-out` and put a generated catalog subset over
  // its allowance of 0. A key is a dotted identifier; a class list never is.
  assert.equal(countIn("t('collab.search.export.left-out')"), 0)
  assert.equal(countIn('const key = "focusRoute.deviceOwner.copy"'), 0)
  // A quoted class list is still a class list.
  assert.equal(countIn('<div className="ml-2 text-right" />'), 2)
  assert.equal(countIn("const cls = 'mr-1 pr-2'"), 2)
})
