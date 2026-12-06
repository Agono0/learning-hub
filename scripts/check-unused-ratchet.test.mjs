import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compare, parseSummary } from './check-unused-ratchet.mjs'

test('reads the counts knip prints, and only those lines', () => {
  const text = [
    'Unused files (554)',
    'apps/web/src/lib/utils.ts',
    'Unused dependencies (9)',
    'Unused exports (1509)',
    'Unused exported types (443)',
    'Duplicate exports (51)',
    'Configuration hints (2)',
  ].join('\n')
  assert.deepEqual(parseSummary(text), {
    'Unused files': 554,
    'Unused dependencies': 9,
    'Unused exports': 1509,
    'Unused exported types': 443,
    'Duplicate exports': 51,
    'Configuration hints': 2,
  })
})

test('a file line is not a category, whatever it contains', () => {
  assert.deepEqual(parseSummary('apps/web/src/components/Foo (2).tsx'), {})
})

test('a category at its ceiling is not a failure', () => {
  const rows = compare({ 'Unused files': 554 }, { 'Unused files': 554 })
  assert.deepEqual(rows, [{ name: 'Unused files', now: 554, was: 554, state: 'same' }])
})

test('one more finding in a category fails it', () => {
  const rows = compare({ 'Unused files': 555, 'Unused exports': 10 }, { 'Unused files': 554, 'Unused exports': 10 })
  assert.deepEqual(
    rows.filter((row) => row.state === 'up'),
    [{ name: 'Unused files', now: 555, was: 554, state: 'up' }],
  )
})

test('a decrease is welcome, not a failure, and says so', () => {
  const rows = compare({ 'Duplicate exports': 46 }, { 'Duplicate exports': 51 })
  assert.deepEqual(rows, [{ name: 'Duplicate exports', now: 46, was: 51, state: 'down' }])
})

test('a category the ceiling has never seen starts from zero, so it cannot slip in', () => {
  const rows = compare({ 'Unresolved imports': 1 }, { 'Unused files': 554 })
  assert.deepEqual(
    rows.filter((row) => row.state === 'up'),
    [{ name: 'Unresolved imports', now: 1, was: 0, state: 'up' }],
  )
})

test('a category that stops being reported counts as zero, not as missing', () => {
  const rows = compare({}, { 'Unused files': 554 })
  assert.deepEqual(rows, [{ name: 'Unused files', now: 0, was: 554, state: 'down' }])
})
