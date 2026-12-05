import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dirtyFrom, unreadableDirt, flagValue } from './format-check-changed.mjs'

// The bytes prettier 3.10.1 wrote into the CI log of run 47527619135, colour and all. This is the
// shape the gate actually receives, and the shape that used to parse to nothing.
const coloured = [
  '[\u001b[33mwarn\u001b[39m] apps/web/package.json',
  '[\u001b[33mwarn\u001b[39m] Code style issues found in the above file. Run Prettier with --write to fix.',
  '',
].join('\n')

test('a coloured warn line still names the file it is about', () => {
  assert.deepEqual(dirtyFrom(coloured), ['apps/web/package.json'])
})

test('the plain shape still parses', () => {
  assert.deepEqual(dirtyFrom('[warn] scripts/ci-changes.mjs\n'), ['scripts/ci-changes.mjs'])
})

test('the summary line is never read as a file', () => {
  assert.deepEqual(
    dirtyFrom('[\u001b[33mwarn\u001b[39m] Code style issues found in the above file.\n'),
    [],
  )
})

test('style issues with no readable path are unreadable, so the gate cannot pass', () => {
  assert.equal(unreadableDirt(coloured), true)
  assert.equal(
    unreadableDirt('Checking formatting...\nAll matched files use Prettier code style!\n'),
    false,
  )
})

test('a missing flag reads as absent, not as the first argument', () => {
  assert.equal(flagValue(['--all'], '--base'), null)
  assert.equal(flagValue(['--base', 'abc123'], '--base'), 'abc123')
})
