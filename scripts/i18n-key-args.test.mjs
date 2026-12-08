// Run: node --test scripts/i18n-key-args.test.mjs
//
// The generator builds a surface's subset from the keys its files name, and the ratchet counts the
// calls it cannot see. These cases pin the line between the two: a ternary with literal branches and
// a read into a file-local map of string literals name keys that are in the file, so they are
// collected and not counted; a variable, a concatenation, a template and a map with one computed
// value stay invisible, because pretending otherwise would hide the calls that really are gaps.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findDynamicKeyCalls, findStaticKeyCalls, staticKeyValues } from './lib/i18n-key-args.mjs'

const MAP = "const LABELS = { alpha: 'demo.alpha', beta: 'demo.beta' }\n"
const READ = `${MAP}const f = (kind) => t(LABELS[kind])\n`
const DOTTED = `${MAP}const f = (kind) => t(LABELS.alpha)\n`
const TERNARY = "const f = (kind) => t(kind === 'a' ? 'demo.alpha' : 'demo.beta')\n"
const NESTED = "const f = (a, b) => t(a ? (b ? 'demo.a' : 'demo.b') : 'demo.c')\n"

test('a ternary with two literal branches names both keys', () => {
  assert.deepEqual(staticKeyValues("kind === 'a' ? 'demo.alpha' : 'demo.beta'", ''), [
    'demo.alpha',
    'demo.beta',
  ])
})

test('a nested ternary names every literal branch', () => {
  assert.deepEqual(staticKeyValues("a ? (b ? 'demo.a' : 'demo.b') : 'demo.c'", ''), [
    'demo.a',
    'demo.b',
    'demo.c',
  ])
})

test('a read into a file-local map names every value in it', () => {
  assert.deepEqual(staticKeyValues('LABELS[kind]', MAP), ['demo.alpha', 'demo.beta'])
  assert.deepEqual(staticKeyValues('LABELS.alpha', MAP), ['demo.alpha', 'demo.beta'])
})

test('a map with one computed value is not a map of literals', () => {
  const computed = "const LABELS = { alpha: 'demo.alpha', beta: pick() }\n"
  assert.equal(staticKeyValues('LABELS[kind]', computed), null)
})

test('a map that is not in the file is not resolved', () => {
  assert.equal(staticKeyValues('LABELS[kind]', "const OTHER = { alpha: 'demo.alpha' }\n"), null)
})

test('a variable, a concatenation and a template name nothing statically', () => {
  assert.equal(staticKeyValues('someKey', MAP), null)
  assert.equal(staticKeyValues("'demo.' + kind", MAP), null)
  assert.equal(staticKeyValues('`demo.${kind}`', MAP), null)
})

test('a ternary with one non-literal branch is not resolved', () => {
  assert.equal(staticKeyValues("kind ? 'demo.alpha' : someKey", MAP), null)
})

test('the nullish coalescing operator is not read as a ternary', () => {
  assert.equal(staticKeyValues("labels[kind] ?? 'demo.alpha'", MAP), null)
})

test('a resolved call is collected for the generator and not counted by the ratchet', () => {
  assert.deepEqual(
    findStaticKeyCalls(READ).map((call) => call.keys),
    [['demo.alpha', 'demo.beta']],
  )
  assert.deepEqual(findDynamicKeyCalls(READ), [])
  assert.deepEqual(
    findStaticKeyCalls(TERNARY).map((call) => call.keys),
    [['demo.alpha', 'demo.beta']],
  )
  assert.deepEqual(findDynamicKeyCalls(TERNARY), [])
})

test('a template call stays in the ratchet and is not collected as a static key', () => {
  const template = 'const f = (tier) => t(`demo.tier.${tier}`)\n'
  assert.deepEqual(findStaticKeyCalls(template), [])
  assert.equal(findDynamicKeyCalls(template).length, 1)
})

test('a variable argument stays in the ratchet', () => {
  const variable = 'const f = (label) => paint(t(label))\n'
  assert.deepEqual(findStaticKeyCalls(variable), [])
  assert.equal(findDynamicKeyCalls(variable).length, 1)
})
