// Run: node --test scripts/commitlint-config.test.mjs
// Guards the merge-bookkeeping ignore in commitlint.config.mjs: the callback
// receives the raw message string, so a property access there fails silently.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import load from '@commitlint/load'
import lint from '@commitlint/lint'

const cwd = fileURLToPath(new URL('..', import.meta.url))
const { rules, ignores, defaultIgnores } = await load({}, { cwd })
const opts = { ignores, defaultIgnores }

test('a hand-written "merge:" subject is ignored', async () => {
  const r = await lint('merge: bring main into feat/x', rules, opts)
  assert.equal(r.valid, true, JSON.stringify(r.errors))
})

test('a hand-written "merge(" subject is ignored', async () => {
  const r = await lint('merge(main): sync', rules, opts)
  assert.equal(r.valid, true, JSON.stringify(r.errors))
})

test('an unknown type still fails', async () => {
  const r = await lint('bogus: something', rules, opts)
  assert.equal(r.valid, false)
})

test('an overlong header still fails', async () => {
  const r = await lint(`feat: ${'x'.repeat(120)}`, rules, opts)
  assert.equal(r.valid, false)
})
