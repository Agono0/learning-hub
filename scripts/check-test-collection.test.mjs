import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectionVerdict, summaryLine } from './check-test-collection.mjs'

const collected = (name) => ({
  name,
  status: 'passed',
  assertionResults: [{ status: 'passed', title: 'runs' }],
})
const failedButCollected = (name) => ({
  name,
  status: 'failed',
  assertionResults: [{ status: 'failed', title: 'does not run', failureMessages: ['boom'] }],
})
const neverCollected = (name) => ({
  name,
  status: 'failed',
  message: 'Failed to resolve import "@/app/does-not-exist"',
  assertionResults: [],
})
const collectedNothing = (name) => ({
  name,
  status: 'passed',
  numPassedTests: 0,
  numFailedTests: 0,
  assertionResults: [{ status: 'pending', title: 'needs a device this box does not have' }],
})

test('a file that never collected is named, and a file whose test failed is not', () => {
  const verdict = collectionVerdict({
    testResults: [
      collected('a.test.tsx'),
      failedButCollected('b.test.tsx'),
      neverCollected('c.test.tsx'),
    ],
  })
  assert.deepEqual(verdict.uncollected, ['c.test.tsx'])
  assert.equal(verdict.collected.length, 2)
  assert.equal(verdict.selected, 3)
  assert.match(summaryLine(verdict), /2 of 3 selected files collected, 1 did not collect/)
  assert.match(summaryLine(verdict), /c\.test\.tsx/)
})

test('a green run says the two counts agree', () => {
  const verdict = collectionVerdict({
    testResults: [collected('a.test.tsx'), collected('b.test.tsx')],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.equal(summaryLine(verdict), 'collection: 2 of 2 selected files collected')
})

test('a run that selected nothing is not a collection failure', () => {
  const verdict = collectionVerdict({ testResults: [] })
  assert.equal(verdict.uncollected.length, 0)
  assert.equal(summaryLine(verdict), 'collection: 0 files selected by this run')
})

test('a skipped file counts as collected, and is named as having executed nothing', () => {
  const verdict = collectionVerdict({
    testResults: [{ name: 's.test.tsx', status: 'pending', assertionResults: [] }],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.deepEqual(verdict.zeroExecuted, ['s.test.tsx'])
})

test('a file that collected and ran no test is named, not counted as exercised (#5824)', () => {
  const verdict = collectionVerdict({
    testResults: [collected('a.test.tsx'), collectedNothing('b.test.tsx')],
  })
  assert.deepEqual(verdict.uncollected, [])
  assert.deepEqual(verdict.zeroExecuted, ['b.test.tsx'])
  assert.match(summaryLine(verdict), /1 collected but executed no test/)
  assert.match(summaryLine(verdict), /b\.test\.tsx/)
})

test('a pass count with no case list still says the file ran something', () => {
  const verdict = collectionVerdict({
    testResults: [
      {
        name: 'c.test.tsx',
        status: 'passed',
        numPassedTests: 4,
        numFailedTests: 0,
        assertionResults: [],
      },
    ],
  })
  assert.deepEqual(verdict.zeroExecuted, [])
})

test('a green run names no file twice', () => {
  const verdict = collectionVerdict({ testResults: [collected('a.test.tsx')] })
  assert.deepEqual(verdict.zeroExecuted, [])
  assert.equal(summaryLine(verdict), 'collection: 1 of 1 selected files collected')
})

test('a report without testResults does not throw', () => {
  assert.equal(collectionVerdict({}).selected, 0)
  assert.equal(collectionVerdict(null).selected, 0)
})
