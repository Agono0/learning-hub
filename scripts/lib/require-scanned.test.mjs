import { test } from 'node:test'
import assert from 'node:assert/strict'

import { emptyScan, requireScanned } from './require-scanned.mjs'

const base = { label: 'check:example', roots: ['apps/web', 'packages'] }

test('a walk that read something has no verdict of its own', () => {
  assert.equal(emptyScan({ ...base, found: 3 }), null)
})

test('a walk that read nothing is a could-not-run that names the roots', () => {
  const verdict = emptyScan({ ...base, found: 0 })
  assert.equal(verdict.code, 2)
  assert.match(verdict.message, /could not run/)
  assert.match(verdict.message, /apps\/web, packages/)
  assert.match(verdict.message, /nothing was checked/)
})

test('a caller that expects zero opts in with a reason', () => {
  assert.equal(emptyScan({ ...base, found: 0, allowEmpty: 'a tree with no routes is legitimate here' }), null)
})

test('requireScanned exits 2 and prints the line when the walk was empty', () => {
  const seen = { code: null, lines: [] }
  requireScanned(
    { ...base, found: 0 },
    { fail: (code) => (seen.code = code), report: (line) => seen.lines.push(line) },
  )
  assert.equal(seen.code, 2)
  assert.equal(seen.lines.length, 1)
  assert.match(seen.lines[0], /nothing was found under apps\/web, packages/)
})

test('requireScanned stays quiet when the walk read something', () => {
  const seen = { code: null, lines: [] }
  requireScanned(
    { ...base, found: 12 },
    { fail: (code) => (seen.code = code), report: (line) => seen.lines.push(line) },
  )
  assert.equal(seen.code, null)
  assert.deepEqual(seen.lines, [])
})
