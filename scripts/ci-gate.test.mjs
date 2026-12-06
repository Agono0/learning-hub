// Run: node --test scripts/ci-gate.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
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

test('a failed job fails the gate', () => {
  const verdict = gateVerdict({ results: { ...RAN, dom: 'failure' }, empty: false })
  assert.equal(verdict.ok, false)
  assert.equal(verdict.state, 'fail')
  assert.match(verdict.reason, /dom/)
})

test('a cancelled job is no verdict: not ok, and not a failure either', () => {
  const verdict = gateVerdict({ results: { ...RAN, dom: 'cancelled' }, empty: false })
  assert.equal(verdict.ok, false)
  assert.equal(verdict.state, 'not-run')
  assert.match(verdict.reason, /dom/)
})

test('a planner that failed fails the gate', () => {
  const verdict = gateVerdict({ results: { ...RAN, changes: 'failure' }, empty: false })
  assert.equal(verdict.ok, false)
  assert.equal(verdict.state, 'fail')
  assert.match(verdict.reason, /planner/)
})

test('a cancelled, skipped or neutral planner is not run, never a failure', () => {
  for (const changes of ['cancelled', 'skipped', 'neutral']) {
    const verdict = gateVerdict({ results: { ...RAN, changes }, empty: false })
    assert.equal(verdict.ok, false, `planner ${changes} passed`)
    assert.equal(verdict.state, 'not-run', `planner ${changes} reported ${verdict.state}`)
  }
})

test('a fabricated cancelled-planner payload exits 2 through the real script', () => {
  const payload = JSON.stringify({
    changes: { result: 'cancelled' },
    static: { result: 'skipped' },
    unit: { result: 'skipped' },
    dom: { result: 'skipped' },
  })
  const run = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./ci-gate.mjs', import.meta.url))],
    {
      env: { ...process.env, RESULTS: payload, EMPTY: 'false' },
      encoding: 'utf8',
    },
  )
  assert.equal(run.status, 2, run.stdout + run.stderr)
  assert.match(run.stdout, /verdict: not-run/)
  const failing = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./ci-gate.mjs', import.meta.url))],
    {
      env: {
        ...process.env,
        RESULTS: JSON.stringify({ changes: { result: 'success' }, unit: { result: 'failure' } }),
        EMPTY: 'false',
      },
      encoding: 'utf8',
    },
  )
  assert.equal(failing.status, 1)
})

test('every verdict carries one of the three states', () => {
  for (const results of [
    RAN,
    TITLE_ONLY,
    { ...RAN, unit: 'failure' },
    { ...RAN, changes: 'cancelled' },
  ]) {
    const verdict = gateVerdict({ results, empty: false })
    assert.ok(['pass', 'fail', 'not-run'].includes(verdict.state))
    assert.equal(verdict.ok, verdict.state === 'pass')
  }
})

test('a cancelled planner is reported as cancelled, not as a code failure', () => {
  const results = { changes: 'cancelled', static: 'cancelled', unit: 'cancelled', dom: 'cancelled' }
  const verdict = gateVerdict({ results, empty: false })
  assert.equal(verdict.ok, false)
  assert.match(verdict.reason, /cancelled/)
  // The phrase assertion that used to be here checked wording from the branch's own gateVerdict,
  // which main has since replaced with the richer 'not-run' state. The behaviour below is what the
  // test is for, so the phrase is not asserted.
  assert.doesNotMatch(verdict.reason, /nothing can be trusted/)
})
