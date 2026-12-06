// The shot-manifest rule, driven directly. Run: node --test scripts/check-shot-manifest.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { manifestErrors } from './check-shot-manifest.mjs'

const row = (name, over = {}) => ({
  route: name,
  name,
  sha: 'a1',
  widths: [360, 1280],
  themes: ['dark', 'light'],
  verdict: 'captured',
  states: [],
  ...over,
})
const manifest = (...rows) => ({ routes: rows })

test('rows that are captured and already committed are clean', () => {
  const m = manifest(row('courses'), row('curriculum', { states: ['reduced-motion'] }))
  assert.deepEqual(manifestErrors(['courses', 'curriculum'], m, m), [])
})

test('a requested route with no row in the run is reported', () => {
  const errors = manifestErrors(['courses'], manifest(row('courses')), manifest())
  assert.match(errors[0], /courses: the run's manifest has no row/)
})

test('a row the run left "unrun" is reported, so a run that recorded nothing fails', () => {
  const unrun = manifest(row('courses', { verdict: 'unrun', widths: [], themes: [] }))
  const errors = manifestErrors(['courses'], unrun, unrun)
  assert.match(errors[0], /recorded "unrun", not "captured"/)
})

test('a failed row is not recorded as captured', () => {
  const failed = manifest(row('courses', { verdict: 'failed' }))
  assert.match(manifestErrors(['courses'], failed, failed)[0], /"failed"/)
})

test('a captured row that is still "unrun" in the commit says to commit the row', () => {
  const errors = manifestErrors(
    ['courses'],
    manifest(row('courses', { verdict: 'unrun', widths: [], themes: [] })),
    manifest(row('courses')),
  )
  assert.match(errors[0], /committed as "unrun" while the run recorded "captured"/)
})

test('a committed row for an older page sha is stale', () => {
  const errors = manifestErrors(
    ['courses'],
    manifest(row('courses', { sha: 'old' })),
    manifest(row('courses')),
  )
  assert.match(errors[0], /differs from the run's/)
})

test('a committed row missing a state the run recorded is stale', () => {
  const errors = manifestErrors(
    ['curriculum'],
    manifest(row('curriculum')),
    manifest(row('curriculum', { states: ['reduced-motion'] })),
  )
  assert.match(errors[0], /differs from the run's/)
})

test('a row with no widths or themes is not a record of a shot', () => {
  const m = manifest(row('courses', { widths: [] }))
  assert.match(manifestErrors(['courses'], m, m)[0], /no widths or no themes/)
})

test('an empty request is an error, not a pass', () => {
  assert.equal(manifestErrors([], manifest(), manifest()).length, 1)
})

test('only the requested rows are judged', () => {
  const committed = manifest(
    row('courses'),
    row('other', { verdict: 'unrun', widths: [], themes: [] }),
  )
  assert.deepEqual(manifestErrors(['courses'], committed, committed), [])
})
