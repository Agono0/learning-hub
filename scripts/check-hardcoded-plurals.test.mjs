import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findHardcodedPlurals } from './hardcoded-plural-rules.mjs'

const scan = (code) => findHardcodedPlurals(code, 'x.tsx')

test('fires on a count and a plural noun typed into the component', () => {
  const found = scan('const label = `${count} dead links`')
  assert.equal(found.length, 1)
  assert.equal(found[0].where, 'x.tsx:1')
  assert.equal(found[0].noun, 'links')
})

test('fires on the fallback shape the defect was found in', () => {
  // `c('dash.action.review.title', `Review ${d.dueCount} cards`)`: the catalog entry and the
  // hand-kept fallback are two sentences, and only one of them gets the plural right.
  const found = scan('const title = c("dash.action.review.title", `Review ${d.dueCount} cards`)')
  assert.equal(found.length, 1)
  assert.equal(found[0].noun, 'cards')
})

test('passes the catalog-reading equivalent', () => {
  assert.deepEqual(scan("const label = t('capture.dead.count', { count: dead.length })"), [])
})

test('does not fire on a noun that merely ends in s', () => {
  assert.deepEqual(scan('const a = `${count} settings`'), [])
  assert.deepEqual(scan('const b = `${name} status`'), [])
  assert.deepEqual(scan('const c = `${total} analysis`'), [])
})

test('does not fire when the count is not attached to the noun', () => {
  // A separator or an "of" between them means the noun belongs to the clause, not to the count.
  assert.deepEqual(scan('const a = `card ${position} of ${total} · grades run the pipeline`'), [])
  assert.deepEqual(scan('const b = `${total}: grades run the pipeline`'), [])
})

test('does not fire on a log line or a URL', () => {
  assert.deepEqual(scan('console.log(`${rows.length} rows`)'), [])
  assert.deepEqual(scan('const href = `/api/mindmaps/${id}/cards`'), [])
})

test('reports the line it found, so the allowlist key is stable', () => {
  const found = scan(['const a = 1', 'const b = 2', 'const c = `${rows.length} rows`'].join('\n'))
  assert.equal(found.length, 1)
  assert.equal(found[0].where, 'x.tsx:3')
})
