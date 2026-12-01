// Run: node --test scripts/commitlint-config.test.mjs
// Guards the merge-bookkeeping ignore in commitlint.config.mjs: the callback
// receives the raw commit message STRING, so a property access there
// (commit.subject) fails silently and the ignore never fires.
// Dependency-free on purpose: the CI plan job runs this without node_modules,
// so @commitlint/load / @commitlint/lint are unavailable. Importing the config
// directly is also exactly what proves the raw-string contract.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import config from '../commitlint.config.mjs'

const ignores = config.ignores ?? []
const isIgnored = (message) => ignores.some((fn) => fn(message))

test('a hand-written "merge:" subject is ignored', () => {
  assert.equal(isIgnored('merge: bring main into feat/x'), true)
})

test('a hand-written "merge(" subject is ignored', () => {
  assert.equal(isIgnored('merge(main): sync'), true)
})

test('match is case-insensitive and uses only the header line', () => {
  assert.equal(isIgnored('Merge: sync\n\nbody line'), true)
})

test('an unknown type is NOT ignored (type-enum still fails it)', () => {
  assert.equal(isIgnored('bogus: something'), false)
})

test('an overlong header is NOT ignored', () => {
  assert.equal(isIgnored(`feat: ${'x'.repeat(120)}`), false)
})

test('header-max-length stays a hard error at 100', () => {
  assert.deepEqual(config.rules['header-max-length'], [2, 'always', 100])
})
