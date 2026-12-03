import { test } from 'node:test'
import assert from 'node:assert/strict'
import { regressions, summaryLine, totals } from './check-logical-direction.mjs'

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
