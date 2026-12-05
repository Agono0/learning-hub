// Run: node --test scripts/ci-gate.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gateVerdict } from './ci-gate.mjs'

const RAN = { changes: 'success', static: 'success', unit: 'success', dom: 'success' }
const TITLE_ONLY = { changes: 'success', static: 'success', unit: 'skipped', dom: 'skipped' }

test('an empty plan never passes, whatever the jobs reported', () => {
  for (const results of [RAN, TITLE_ONLY, {}]) {
    const verdict = gateVerdict({ results, empty: true })
    assert.equal(verdict.ok, false, `empty plan passed with ${JSON.stringify(results)}`)
    assert.match(verdict.reason, /zero changed files/)
  }
})

test('a plan that verified something passes when every job that ran succeeded', () => {
  assert.equal(gateVerdict({ results: RAN, empty: false }).ok, true)
  assert.equal(gateVerdict({ results: TITLE_ONLY, empty: false }).ok, true)
})

test('a failed or cancelled job fails the gate', () => {
  for (const result of ['failure', 'cancelled']) {
    const verdict = gateVerdict({ results: { ...RAN, dom: result }, empty: false })
    assert.equal(verdict.ok, false)
    assert.match(verdict.reason, /dom/)
  }
})

test('a planner that did not succeed fails the gate', () => {
  const verdict = gateVerdict({ results: { ...RAN, changes: 'failure' }, empty: false })
  assert.equal(verdict.ok, false)
  assert.match(verdict.reason, /planner/)
})

test('a cancelled planner is reported as cancelled, not as a code failure', () => {
  const results = { changes: 'cancelled', static: 'cancelled', unit: 'cancelled', dom: 'cancelled' }
  const verdict = gateVerdict({ results, empty: false })
  assert.equal(verdict.ok, false)
  assert.match(verdict.reason, /cancelled/)
  assert.match(verdict.reason, /not a code failure/)
  assert.doesNotMatch(verdict.reason, /nothing can be trusted/)
})
