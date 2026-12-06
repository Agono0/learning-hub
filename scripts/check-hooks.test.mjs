// Run: node --test scripts/check-hooks.test.mjs
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { describe as describeKey, findingsFrom, regressions, staleEntries } from './hooks-rules.mjs'

const dep = (path, message, line = 10) => ({
  category: 'lint/correctness/useExhaustiveDependencies',
  location: { path, start: { line, column: 3 } },
  message,
})
const top = (path, message, line = 10) => ({
  category: 'lint/correctness/useHookAtTopLevel',
  location: { path, start: { line, column: 3 } },
  message,
})

describe('findings', () => {
  it('keeps only the two hooks rules', () => {
    const found = findingsFrom([
      dep('a.tsx', 'missing x'),
      {
        category: 'lint/style/useConst',
        location: { path: 'a.tsx', start: { line: 1 } },
        message: 'm',
      },
    ])
    assert.deepEqual(Object.keys(found), [
      'a.tsx|lint/correctness/useExhaustiveDependencies|missing x',
    ])
  })

  it('ignores line and column, so an edit above a finding is not a new finding', () => {
    assert.deepEqual(
      findingsFrom([dep('a.tsx', 'missing x', 10)]),
      findingsFrom([dep('a.tsx', 'missing x', 99)]),
    )
  })

  it('counts two of the same finding in one file as two', () => {
    assert.equal(
      findingsFrom([dep('a.tsx', 'missing x'), dep('a.tsx', 'missing x', 40)])[
        'a.tsx|lint/correctness/useExhaustiveDependencies|missing x'
      ],
      2,
    )
  })
})

describe('ratchet', () => {
  const key = 'a.tsx|lint/correctness/useExhaustiveDependencies|missing x'

  it('treats a finding the baseline does not list as a regression', () => {
    assert.equal(regressions({ [key]: 1 }, {}).length, 1)
  })

  it('passes a finding at its baselined count', () => {
    assert.deepEqual(regressions({ [key]: 1 }, { [key]: 1 }), [])
  })

  it('fails when a baselined finding appears one more time', () => {
    const bad = regressions({ [key]: 2 }, { [key]: 1 })
    assert.equal(bad.length, 1)
    assert.equal(bad[0].was, 1)
    assert.equal(bad[0].now, 2)
  })

  it('lets an allowlisted finding through', () => {
    assert.deepEqual(
      regressions({ [key]: 3 }, {}, { [key]: 'a plain useUp() helper, not a hook' }),
      [],
    )
  })

  it('reports a baseline entry that no longer matches, so a fix has to lower the baseline', () => {
    assert.deepEqual(staleEntries({}, { [key]: 1 }), [{ key, was: 1, now: 0 }])
    assert.deepEqual(staleEntries({ [key]: 1 }, { [key]: 1 }), [])
  })

  it('reports a count the tree no longer reaches, so a partway fix cannot sit silently', () => {
    // Three sites in one file carried the same message and two were fixed: 3 recorded, 1 left.
    // `regressions` passes it (it only fails on an increase) and the entry used to pass too.
    assert.deepEqual(staleEntries({ [key]: 1 }, { [key]: 3 }), [{ key, was: 3, now: 1 }])
  })

  it('does not report a count the tree exceeds, because that is a regression', () => {
    assert.deepEqual(staleEntries({ [key]: 4 }, { [key]: 3 }), [])
  })

  it('does not report an allowlisted entry as stale', () => {
    assert.deepEqual(staleEntries({}, {}, { [key]: 'reason' }), [])
    assert.deepEqual(staleEntries({ [key]: 1 }, { [key]: 3 }, { [key]: 'reason' }), [])
  })

  it('names the file, the rule and the message in a failure line', () => {
    const { path, rule, message } = describeKey(key)
    assert.equal(path, 'a.tsx')
    assert.equal(rule, 'useExhaustiveDependencies')
    assert.equal(message, 'missing x')
  })

  it('sees a conditional hook call as its own rule', () => {
    const found = findingsFrom([top('b.tsx', 'This hook is being called conditionally')])
    assert.deepEqual(Object.keys(found), [
      'b.tsx|lint/correctness/useHookAtTopLevel|This hook is being called conditionally',
    ])
  })
})
