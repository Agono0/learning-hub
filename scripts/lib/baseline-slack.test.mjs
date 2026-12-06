import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reportSlack, slackCounts, slackEntries } from './baseline-slack.mjs'

test('an entry the tree still has is not slack', () => {
  assert.deepEqual(slackEntries(['a', 'b'], ['a', 'b']), [])
})

test('an entry the tree no longer has is slack, sorted and de-duplicated', () => {
  assert.deepEqual(slackEntries(['b', 'a', 'c', 'b'], ['a']), ['b', 'c'])
})

test('a Map of violations is read by key, not as [key, value] pairs', () => {
  const violations = new Map([
    ['a', { file: 'a' }],
    ['b', {}],
  ])
  assert.deepEqual(slackEntries(['a', 'b', 'c'], violations), ['c'])
})

test('a count below its baseline is slack, and one at or above it is not', () => {
  assert.deepEqual(slackCounts({ a: 3, b: 1, c: 2 }, { a: 3, b: 0, c: 4 }), [
    'b: baseline 1, now 0',
  ])
})

test('a baselined key the tree does not mention at all is slack', () => {
  assert.deepEqual(slackCounts({ gone: 1 }, {}), ['gone: baseline 1, now 0'])
})

test('nothing to report says so by returning false', () => {
  assert.equal(reportSlack({ gate: 'x', entries: [], command: 'node x.mjs --update' }), false)
})

test('slack is a failure, names the entries, and names the command that clears it', () => {
  const said = []
  const original = console.error
  console.error = (line) => said.push(String(line))
  try {
    assert.equal(
      reportSlack({ gate: 'x', entries: ['a', 'b'], command: 'node x.mjs --update' }),
      true,
    )
  } finally {
    console.error = original
  }
  const text = said.join('\n')
  assert.match(text, /x: 2 baselined finding\(s\) no longer happen in this tree/)
  assert.match(text, /gone: a/)
  assert.match(text, /gone: b/)
  assert.match(text, /node x\.mjs --update/)
  assert.match(text, /delete just these entries by hand/)
})

test('a long list is summarised rather than printed whole', () => {
  const said = []
  const original = console.error
  console.error = (line) => said.push(String(line))
  try {
    const entries = Array.from({ length: 30 }, (_, i) => `entry-${i}`)
    reportSlack({ gate: 'x', entries, command: 'node x.mjs --update' })
  } finally {
    console.error = original
  }
  const gone = said.filter((line) => line.startsWith('  gone: '))
  assert.equal(gone.length, 13)
  assert.match(said.join('\n'), /gone: and 18 more/)
})
