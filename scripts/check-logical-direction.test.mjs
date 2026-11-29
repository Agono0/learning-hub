import { test } from 'node:test'
import assert from 'node:assert/strict'
import { regressions } from './check-logical-direction.mjs'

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
