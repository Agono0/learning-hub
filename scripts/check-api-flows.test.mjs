/**
 * The unreadable ratchet: what it counts, and that a count past the recorded one is the finding.
 * No filesystem here - the pieces that decide are `countByFile` and `unreadableGrowth`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countByFile, unreadableGrowth } from './check-api-flows.mjs'

const unreadable = [
  { kind: 'dynamic', file: 'src/a.tsx', line: 1 },
  { kind: 'dynamic', file: 'src/a.tsx', line: 9 },
  { kind: 'concatenated', file: 'src/b.tsx', line: 3 },
]

test('the baseline records where the unreadable calls are, not only how many', () => {
  assert.deepEqual(countByFile(unreadable), { 'src/a.tsx': 2, 'src/b.tsx': 1 })
})

test('a count that matches the record is not a finding, and one past it is', () => {
  assert.equal(unreadableGrowth(unreadable, { unreadable: 3 }).growth, 0)
  assert.equal(unreadableGrowth(unreadable, { unreadable: 2 }).growth, 1)
  // Paying one down is not a failure either; the ratchet only moves the one way that costs.
  assert.equal(unreadableGrowth(unreadable, { unreadable: 5 }).growth, -2)
})
